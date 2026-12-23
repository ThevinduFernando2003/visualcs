/* VisualCS simulation — ethical theories: a utilitarian stakeholder table for three release options, the egoist's view, rights abridged, Kant's universalisation test, virtue, the quick tests, and the utilitarian totals as the number of wrong payslips grows (all from VCS.eththeory) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('ethical-theories', function (kit) {
    const T = VCS.eththeory, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Four ethical lenses on one release');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8', OC = [RED, GREEN, AMBER];
    let n = 100;
    function build() {
      const u = T.utilitarian(n), v = T.verdicts(n);
      return [
        { s: 1, ph: 'table', t: `Utilitarian table — ${n} wrong payslips`, x: 'Each row is a stakeholder group: number of people and the utility per person under each option. Multiply and add down each column.' },
        { s: 1, ph: 'totals', t: `Totals: A ${u[0]}, B ${u[1]}, C ${u[2]} → ${T.OPTIONS[v.utilitarian]}`, x: `Utilitarianism picks the largest total. The egoistic manager only looks at their own row and picks ${T.OPTIONS[v.egoist]}.` },
        { s: 2, ph: 'rights', t: 'Rights abridged and duties neglected', x: 'Deontology ignores totals and asks which rights each option violates. Every right comes with a duty on someone.' },
        { s: 3, ph: 'kant', t: 'Kant: universalise the maxim; are people used merely as means?', x: 'A silent release cannot be universalised — if everyone hid defects, no software would be trusted. It also uses users merely as a means to meet the deadline.' },
        { s: 4, ph: 'verdict', t: 'Compare verdicts', x: 'Where utilitarianism, rights, Kant and virtue agree, the decision is strongly defensible. The quick tests flag the silent release at once.' },
        { s: 5, ph: 'sweep', t: `Utilitarian totals as wrong payslips grow — delay wins from ${T.crossover()}`, x: 'As more payslips are wrong, disclosure costs more and delaying becomes the utilitarian choice. The rights- and Kant-based verdicts do not change with the number.', end: true }
      ];
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), u = T.utilitarian(n), v = T.verdicts(n), tb = T.table(n);
      head.innerHTML = `<span class="ht-pill">wrong payslips ${n}</span><span class="ht-pill b">A ${u[0]} · B ${u[1]} · C ${u[2]}</span><span class="ht-pill g">utilitarian: ${'ABC'[v.utilitarian]}</span>`;
      if (fr.ph === 'table' || fr.ph === 'totals') {
        const rows = tb.map(r => [r[0], String(r[1]), ...r[2].map(x => `${x} → ${+(x * r[1]).toFixed(2)}`)]);
        if (fr.ph === 'totals') rows.push(['TOTAL', '', ...u.map(String)]);
        plot.table(ctx, 30, 30, [['Stakeholder', 'People', 'A silent', 'B disclose', 'C delay'], ...rows], { colW: [300, 90, 180, 180, 180], rowH: 42, head: true, size: 13, fill: (r, k) => (fr.ph === 'totals' && r === rows.length && k - 2 === v.utilitarian ? VCS.rgba(GREEN, 0.3) : k >= 2 && r > 0 ? VCS.rgba(OC[k - 2], 0.07) : null) });
        calc.textContent = `U = Σ people × utility · egoist (manager’s row): ${tb[0][2].join(' / ')} → ${'ABC'[v.egoist]}`; return;
      }
      if (fr.ph === 'rights') {
        T.RIGHTS.forEach(([r, d, by], q) => { const y = 40 + q * 100; ctx.save(); ctx.fillStyle = VCS.rgba(AMBER, 0.1); ctx.fillRect(30, y, 600, 84); ctx.restore(); plot.label(ctx, r, 44, y + 32, { size: 13, weight: 800 }); plot.label(ctx, '↔ ' + d, 44, y + 58, { size: 12, color: th.muted }); by.forEach((b, o) => plot.label(ctx, b ? '✗' : '✓', 700 + o * 100, y + 50, { size: 24, weight: 800, align: 'center', color: b ? RED : GREEN })); });
        ['A', 'B', 'C'].forEach((o, k) => plot.label(ctx, o, 700 + k * 100, 26, { size: 15, weight: 800, align: 'center', color: OC[k] }));
        calc.textContent = `rights abridged: A ${v.rv[0]} · B ${v.rv[1]} · C ${v.rv[2]} → fewest: ${v.rights.map(o => 'ABC'[o]).join(', ')}`; return;
      }
      if (fr.ph === 'kant') {
        T.KANT.forEach((k, o) => { const y = 30 + o * 118; ctx.save(); ctx.fillStyle = VCS.rgba(OC[o], 0.1); ctx.fillRect(30, y, 940, 104); ctx.restore(); plot.label(ctx, `${'ABC'[o]}: “${k.maxim}”`, 44, y + 26, { size: 14, weight: 800, color: OC[o] }); plot.label(ctx, `universal law? ${k.universal ? '✓' : '✗'}     persons as ends? ${k.means ? '✗' : '✓'}`, 44, y + 52, { size: 13, weight: 700 }); const w = k.why, cut = w.lastIndexOf(' ', 120); plot.label(ctx, w.length > 125 ? w.slice(0, cut) : w, 44, y + 74, { size: 11.5, color: th.muted }); if (w.length > 125) plot.label(ctx, w.slice(cut + 1), 44, y + 92, { size: 11.5, color: th.muted }); });
        calc.textContent = 'Kant 1: could everyone act on this maxim? · Kant 2: never treat people merely as means'; return;
      }
      if (fr.ph === 'verdict') {
        const rowsV = [['Egoism', [v.egoist]], ['Utilitarianism', [v.utilitarian]], ['Rights & duties', v.rights], ['Kant', v.kant], ['Virtue', v.virtue]];
        ['A silent', 'B disclose', 'C delay'].forEach((o, k) => plot.label(ctx, o, 460 + k * 170, 30, { size: 14, weight: 800, align: 'center', color: OC[k] }));
        rowsV.forEach(([nm, ok], q) => { const y = 50 + q * 44; plot.label(ctx, nm, 60, y + 24, { size: 14, weight: 800 }); [0, 1, 2].forEach(o => { const yes = ok.includes(o); ctx.save(); ctx.fillStyle = yes ? VCS.rgba(OC[o], 0.75) : VCS.rgba(GREY, 0.1); ctx.fillRect(390 + o * 170, y, 140, 36); ctx.restore(); if (yes) plot.label(ctx, '✓', 460 + o * 170, y + 25, { size: 18, weight: 800, align: 'center', color: '#fff' }); }); });
        plot.label(ctx, 'Quick tests on A:', 60, 300, { size: 13, weight: 800 }); T.QUICK.forEach(([q0], k) => { const x = 60 + k * 132; ctx.save(); ctx.fillStyle = VCS.rgba(RED, 0.15); ctx.fillRect(x, 314, 124, 40); ctx.restore(); plot.label(ctx, q0.replace('Other person’s shoes', 'Other’s shoes'), x + 62, 330, { size: 11, weight: 700, align: 'center' }); plot.label(ctx, 'fails', x + 62, 347, { size: 10.5, align: 'center', color: RED }); });
        calc.textContent = `B is chosen by ${rowsV.filter(r => r[1].includes(1)).length} of ${rowsV.length} frameworks`; return;
      }
      const X0 = 90, Y0 = 350, NMAX = 2500, us = []; for (let k = 0; k <= NMAX; k += 50) us.push([k, T.utilitarian(k)]);
      const lo = Math.min(...us.flatMap(p => p[1])), hi = Math.max(...us.flatMap(p => p[1])), Xs = k => X0 + k / NMAX * 860, Ys = y => Y0 - (y - lo) / (hi - lo) * 300;
      plot.line(ctx, [[X0, Ys(0)], [X0 + 860, Ys(0)]], th.axis, 1); [0, 1, 2].forEach(o => plot.line(ctx, us.map(p => [Xs(p[0]), Ys(p[1][o])]), OC[o], 2.5));
      const x = T.crossover(); plot.line(ctx, [[Xs(x), 30], [Xs(x), Y0]], GREY, 1.5, [5, 4]); plot.label(ctx, `n = ${x}`, Xs(x) + 6, 44, { size: 12, weight: 800, color: th.muted });
      plot.line(ctx, [[Xs(n), 30], [Xs(n), Y0]], PURPLE, 2); ['A silent', 'B disclose', 'C delay'].forEach((o, k) => plot.label(ctx, o, X0 + 870, Ys(us[us.length - 1][1][k]) + 4, { size: 11, weight: 800, color: OC[k], align: 'right' }));
      for (let k = 0; k <= NMAX; k += 500) plot.label(ctx, String(k), Xs(k), Y0 + 18, { size: 11, align: 'center', color: th.muted }); plot.label(ctx, 'wrong payslips', X0 + 430, Y0 + 38, { size: 12, align: 'center', color: th.muted });
      calc.textContent = `B − C = 995 − 1.2n + 504 → delay wins when n > 1249.2 · at n = ${n}: ${T.OPTIONS[v.utilitarian]}`;
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'wrong payslips', 0, 2500, 50, n, v => { n = v; kit.setFrames(build(), true); }, v => String(v));
    return { frames: build(), render };
  });
})();
