/* VisualCS simulation — group behaviour: Tuckman's stages, a punctuated-equilibrium project, Asch conformity by majority size, status and the deviance chain, Ringelmann's social loafing and communication links with a size slider, cohesiveness × performance norms, strong and weak faultlines, a nominal-group vote and a Condorcet majority with an accuracy slider (all from VCS.ob) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('group-behaviour', function (kit) {
    const O = VCS.ob, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Group behaviour');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', PURPLE = '#7c3aed', GREEN = '#16a34a', AMBER = '#d97706', RED = '#dc2626', SLATE = '#475569', CYAN = '#0891b2';
    const SC = [SLATE, RED, AMBER, GREEN, PURPLE];
    let n = 5, p = 0.6;
    function build() {
      const f = [], L = O.loafing(n);
      O.TUCKMAN.forEach(([s, d], k) => f.push({ s: 0, ph: 'tuck', k, t: `Stage ${k + 1}: ${s} — ${d}`, x: 'Tuckman’s five stages. Real groups move at different speeds, get stuck (often in storming) and can regress.' }));
      f.push({ s: 0, ph: 'pe', t: 'Punctuated equilibrium: inertia, a midpoint transition, then a final burst', x: 'Temporary groups with deadlines: the first meeting sets direction, little happens until half the time has gone, then the group re-plans; the last meeting is a rush.' });
      f.push({ s: 1, ph: 'asch', t: 'Conformity (Asch): about a third of answers follow a unanimous wrong majority', x: 'Norms are enforced by sanctions — praise and status, or ostracism and criticism. Conformity jumps from one to three confederates, then levels off.' });
      f.push({ s: 2, ph: 'dev', t: 'Status and deviance: high status buys freedom from norms; deviance spreads through moods', x: 'Status comes from power, contribution to goals and valued personal traits. Deviant behaviour starts a chain: negative behaviour → negative group mood → poor co-ordination → low performance.' });
      f.push({ s: 3, ph: 'loaf', t: `Social loafing with ${n} members: each gives ${Math.round(L.e * 100)}% → output ${L.output} (loss ${L.loss}); ${O.links(n)} links`, x: 'Ringelmann: effort per person falls as groups grow, and communication links grow as n(n − 1)/2. Make contributions identifiable, set group goals, use peer evaluation. Move the size slider.' });
      f.push({ s: 4, ph: 'coh', t: 'Cohesiveness amplifies performance norms', x: 'High cohesion with high norms is best; high cohesion with low norms is worst — a tight group that agrees to do little.' });
      f.push({ s: 4, ph: 'fault', t: `Faultlines: strong (${O.faultline(O.STRONG)} attributes align) vs weak (${O.faultline(O.WEAK)})`, x: 'When age, gender and background line up, a group splits into subgroups that compete, trust less and learn more slowly.' });
      f.push({ s: 5, ph: 'ngt', t: `Nominal group technique: lowest rank-sum wins → ${O.NGT_IDEAS[O.ngt().win]}`, x: 'Write ideas silently, present them one at a time, discuss for clarity, then rank independently. Everyone gets an equal voice; groupthink has little room.' });
      f.push({ s: 5, ph: 'cond', t: `Independent majority of ${n} members, each right with p = ${p}: P(correct) = ${O.majority(n % 2 ? n : n + 1, p)}${n % 2 ? '' : ` (n rounded up to ${n + 1})`}`, x: 'Groups beat individuals only if members think independently and are better than chance — exactly what groupthink and groupshift undermine. Move the accuracy slider below 0.5.', end: true });
      return f;
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), L = O.loafing(n);
      head.innerHTML = `<span class="ht-pill">n = ${n}</span><span class="ht-pill b">output ${L.output}</span><span class="ht-pill g">p = ${p}</span>`;
      if (fr.ph === 'tuck') {
        const perf = [0.25, 0.15, 0.5, 0.9, 0.4];
        O.TUCKMAN.forEach(([s, d], k) => { const x = 40 + k * 190, y = 330 - k * 40, on = k <= fr.k; ctx.save(); ctx.fillStyle = VCS.rgba(SC[k], on ? 0.8 : 0.1); ctx.fillRect(x, y - 60, 170, 60); ctx.restore(); plot.label(ctx, s, x + 85, y - 26, { size: 16, weight: 800, align: 'center', color: on ? '#fff' : SC[k] }); if (on) plot.label(ctx, d, x + 85, y + 20, { size: 11, align: 'center' }); });
        const pts = perf.slice(0, fr.k + 1).map((v, k) => [125 + k * 190, 95 - v * 60]); if (pts.length > 1) plot.line(ctx, pts, BLUE, 3); pts.forEach(([x, y]) => plot.circle(ctx, x, y, 5, BLUE, { fill: BLUE }));
        plot.label(ctx, 'effectiveness (illustrative)', 40, 22, { size: 12, weight: 700, color: BLUE });
        calc.textContent = O.TUCKMAN.slice(0, fr.k + 1).map(x => x[0]).join(' → '); return;
      }
      if (fr.ph === 'pe') {
        const X = t => 90 + t * 68, Y = v => 370 - v * 320;
        plot.line(ctx, [[X(0), Y(0)], [X(12), Y(0)]], th.axis, 1.5); plot.line(ctx, [[X(0), Y(0)], [X(0), Y(1)]], th.axis, 1.5);
        plot.line(ctx, [[X(0), Y(0)], [X(12), Y(1)]], VCS.rgba('#94a3b8', 0.6), 2, [6, 4]); plot.line(ctx, O.PUNCTUATED.map((v, t) => [X(t), Y(v)]), PURPLE, 3.5);
        O.PUNCTUATED.forEach((v, t) => { plot.circle(ctx, X(t), Y(v), 4, PURPLE, { fill: PURPLE }); plot.label(ctx, `wk ${t}`, X(t), Y(0) + 18, { size: 10.5, align: 'center', color: th.muted }); });
        plot.line(ctx, [[X(6), Y(0)], [X(6), Y(1)]], RED, 2, [5, 4]); plot.label(ctx, 'midpoint transition', X(6) + 6, Y(0.95), { size: 12.5, weight: 800, color: RED });
        plot.label(ctx, 'phase 1: inertia', X(1), Y(0.3), { size: 12.5, weight: 700, color: SLATE }); plot.label(ctx, 'phase 2', X(8.5), Y(0.7), { size: 12.5, weight: 700, color: SLATE }); plot.label(ctx, 'final burst', X(11) - 10, Y(1) + 4, { size: 12.5, weight: 700, align: 'right', color: GREEN });
        calc.textContent = `share done: ${O.PUNCTUATED.map(v => Math.round(v * 100) + '%').join(' ')}`; return;
      }
      if (fr.ph === 'asch') {
        const X = k => 120 + k * 135, Y = v => 370 - v * 8;
        plot.line(ctx, [[90, Y(0)], [930, Y(0)]], th.axis, 1.5);
        O.ASCH.forEach(([m, c], k) => { ctx.save(); ctx.fillStyle = VCS.rgba(AMBER, 0.8); ctx.fillRect(X(k), Y(c), 90, Y(0) - Y(c)); ctx.restore(); plot.label(ctx, `${c}%`, X(k) + 45, Y(c) - 8, { size: 14, weight: 800, align: 'center' }); plot.label(ctx, `${m} in majority`, X(k) + 45, Y(0) + 20, { size: 12, align: 'center' }); });
        plot.label(ctx, '% of critical trials conforming to a wrong answer (Asch, 1955)', 90, 30, { size: 12.5, weight: 700, color: th.muted });
        calc.textContent = 'one dissenting ally sharply reduces conformity — a reason to appoint a devil’s advocate'; return;
      }
      if (fr.ph === 'dev') {
        ['Power over others', 'Contribution to goals', 'Valued personal traits'].forEach((s, k) => { ctx.save(); ctx.fillStyle = VCS.rgba(PURPLE, 0.75); ctx.fillRect(40, 50 + k * 70, 230, 52); ctx.restore(); plot.label(ctx, s, 155, 81 + k * 70, { size: 13.5, weight: 800, align: 'center', color: '#fff' }); plot.arrow(ctx, 270, 76 + k * 70, 330, 140, PURPLE, { w: 1.5 }); });
        plot.circle(ctx, 390, 140, 58, PURPLE, { fill: VCS.rgba(PURPLE, 0.85) }); plot.label(ctx, 'Status', 390, 146, { size: 16, weight: 800, align: 'center', color: '#fff' });
        ['more freedom to deviate', 'resists conformity', 'speaks & interrupts more'].forEach((s, k) => plot.label(ctx, `• ${s}`, 470, 110 + k * 24, { size: 12.5, weight: 600 }));
        const chain = ['Negative behaviour', 'Negative group mood', 'Poor co-ordination', 'Low performance'];
        chain.forEach((s, k) => { const x = 40 + k * 240; ctx.save(); ctx.fillStyle = VCS.rgba(RED, 0.15 + k * 0.2); ctx.fillRect(x, 300, 200, 60); ctx.restore(); plot.label(ctx, s, x + 100, 335, { size: 13.5, weight: 800, align: 'center', color: k > 1 ? '#fff' : RED }); if (k < 3) plot.arrow(ctx, x + 202, 330, x + 238, 330, RED, { w: 2 }); });
        plot.label(ctx, 'deviance chain', 40, 290, { size: 12.5, weight: 700, color: RED });
        calc.textContent = 'causes of deviance: inequity, dissatisfaction, culture, stress, weak leadership, peers, opportunity, personality'; return;
      }
      if (fr.ph === 'loaf') {
        const X = k => 90 + k * 62, Y = v => 380 - v * 300;
        plot.line(ctx, [[70, Y(0)], [600, Y(0)]], th.axis, 1.5);
        O.RINGELMANN.forEach((e, k) => { const on = k + 1 === n; ctx.save(); ctx.fillStyle = VCS.rgba(on ? RED : AMBER, on ? 0.85 : 0.45); ctx.fillRect(X(k), Y(e), 46, Y(0) - Y(e)); ctx.restore(); plot.label(ctx, `${Math.round(e * 100)}%`, X(k) + 23, Y(e) - 6, { size: 11.5, weight: 700, align: 'center' }); plot.label(ctx, String(k + 1), X(k) + 23, Y(0) + 18, { size: 12, align: 'center' }); });
        plot.label(ctx, 'effort per person vs group size (Ringelmann)', 70, 30, { size: 12.5, weight: 700, color: th.muted });
        const cx = 800, cy = 210, R = 120, P = Array.from({ length: n }, (_, k) => [cx + R * Math.cos(-Math.PI / 2 + k * 2 * Math.PI / n), cy + R * Math.sin(-Math.PI / 2 + k * 2 * Math.PI / n)]);
        for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) plot.line(ctx, [P[a], P[b]], VCS.rgba(BLUE, 0.35), 1.2);
        P.forEach(([x, y]) => plot.circle(ctx, x, y, 13, BLUE, { fill: BLUE }));
        plot.label(ctx, `${O.links(n)} links`, cx, 380, { size: 16, weight: 800, align: 'center', color: BLUE });
        calc.textContent = `output = ${n} × ${L.e} = ${L.output} solo-equivalents · process loss ${L.loss} · links n(n − 1)/2 = ${O.links(n)}`; return;
      }
      if (fr.ph === 'coh') {
        const cells = [[true, true, 520, 60], [true, false, 120, 60], [false, true, 520, 230], [false, false, 120, 230]], val = { 'High productivity': 1, 'Moderate productivity': 0.6, 'Low-to-moderate productivity': 0.4, 'Low productivity': 0.15 };
        cells.forEach(([c, nm, x, y]) => { const r = O.cohesionNorms(c, nm), v = val[r]; ctx.save(); ctx.fillStyle = VCS.rgba(v > 0.5 ? GREEN : v > 0.3 ? AMBER : RED, 0.25 + v * 0.55); ctx.fillRect(x, y, 380, 150); ctx.restore(); plot.label(ctx, r, x + 190, y + 80, { size: 17, weight: 800, align: 'center', color: '#fff' }); });
        plot.label(ctx, 'LOW norms', 310, 420, { size: 12, weight: 800, align: 'center', color: th.muted }); plot.label(ctx, 'HIGH norms', 710, 420, { size: 12, weight: 800, align: 'center', color: th.muted }); plot.label(ctx, 'high cohesion', 110, 140, { size: 12, weight: 800, align: 'right', color: th.muted }); plot.label(ctx, 'low cohesion', 110, 310, { size: 12, weight: 800, align: 'right', color: th.muted });
        calc.textContent = 'build cohesion: smaller group, agreed goals, time together, status, competition with other groups, group rewards, isolation'; return;
      }
      if (fr.ph === 'fault') {
        const draw4 = (G, x0, title, c) => { plot.label(ctx, title, x0 + 200, 40, { size: 15, weight: 800, align: 'center', color: c }); G.forEach((m, k) => { const x = x0 + (k % 2) * 210, y = 70 + Math.floor(k / 2) * 150; ctx.save(); ctx.fillStyle = VCS.rgba(m[2] === 'Asian' ? AMBER : CYAN, 0.25); ctx.fillRect(x, y, 190, 120); ctx.restore(); m.forEach((a, q) => plot.label(ctx, a, x + 95, y + 34 + q * 28, { size: 14, weight: 700, align: 'center' })); }); };
        draw4(O.STRONG, 40, `Strong faultline — ${O.faultline(O.STRONG)} attributes split cleanly`, RED); draw4(O.WEAK, 540, `Weak faultline — at most ${O.faultline(O.WEAK)}`, GREEN);
        plot.line(ctx, [[40, 205], [440, 205]], RED, 3, [8, 4]);
        calc.textContent = 'strong faultlines → competing subgroups, less trust, slower learning, more conflict'; return;
      }
      if (fr.ph === 'ngt') {
        const g = O.ngt(), rows = [['Member', ...O.NGT_IDEAS], ...O.NGT_RANKS.map((r, k) => [`#${k + 1}`, ...r.map(String)]), ['Rank-sum', ...g.sums.map(String)]];
        plot.table(ctx, 60, 40, rows, { colW: [120, 170, 150, 190, 200], rowH: 44, head: true, size: 13, fill: (r, c) => (c - 1 === g.win ? VCS.rgba(GREEN, r === rows.length - 1 ? 0.4 : 0.15) : null) });
        calc.textContent = `rank-sums ${g.sums.join(', ')} → lowest = ${O.NGT_IDEAS[g.win]}`; return;
      }
      const X = k => 90 + k * 52, Y = v => 380 - v * 320, ns = [1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25, 27, 29, 31];
      plot.line(ctx, [[70, Y(0)], [930, Y(0)]], th.axis, 1.5); plot.line(ctx, [[70, Y(0.5)], [930, Y(0.5)]], VCS.rgba('#94a3b8', 0.5), 1, [4, 4]);
      [[p, BLUE], [0.4, RED], [0.75, GREEN]].forEach(([q, c], j) => { if (j > 0 && Math.abs(q - p) < 1e-9) return; plot.line(ctx, ns.map((m, k) => [X(k), Y(O.majority(m, q))]), c, j === 0 ? 3.5 : 1.8, j === 0 ? null : [6, 4]); plot.label(ctx, `p = ${q}`, X(15) + 6, Y(O.majority(31, q)) + 4, { size: 12, weight: 800, color: c }); });
      ns.forEach((m, k) => { if (k % 2 === 0) plot.label(ctx, String(m), X(k), Y(0) + 18, { size: 11, align: 'center', color: th.muted }); });
      plot.label(ctx, 'P(majority correct) vs group size (independent voters)', 70, 30, { size: 12.5, weight: 700, color: th.muted });
      calc.textContent = `n = 5: ${O.majority(5, p)} · n = 9: ${O.majority(9, p)} · n = 31: ${O.majority(31, p)} (p = ${p})`;
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'group size n', 1, 8, 1, n, v => { n = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)}`);
    kit.slider(ctrl, 'member accuracy p', 0.3, 0.9, 0.05, p, v => { p = Math.round(v * 100) / 100; kit.setFrames(build(), true); }, v => `${(+v).toFixed(2)}`);
    return { frames: build(), render };
  });
})();
