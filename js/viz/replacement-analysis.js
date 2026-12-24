/* VisualCS simulation — replacement analysis: the machine’s year-by-year cost table, the average annual cost curve split into capital-loss and maintenance shares with its minimum, the marginal-vs-average stopping rule, the discounted weighted average annual cost W(n) (slider: interest rate), waves of expected bulb failures N_k settling to N₀/mean life, and group vs individual replacement cost per week (slider: group price per bulb); from VCS.aor */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('replacement-analysis', function (kit) {
    const A = VCS.aor, D = A.DATA, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Replacement analysis');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', AMBER = '#d97706', RED = '#dc2626', PURPLE = '#7c3aed';
    let r = 0.1, cg = 0.5;
    const M = D.machine, ra = A.replaceAvg(M.C, M.maint, M.resale);
    function axes(ctx, L, R, T, B, th) { plot.line(ctx, [[L, B], [R, B]], th.muted, 1); plot.line(ctx, [[L, T], [L, B]], th.muted, 1); }
    function build() {
      const f = [], rd = A.replaceDisc(D.disc10.C, D.disc10.run, r), gr = A.groupReplace(D.bulbs.N, D.bulbs.p, D.bulbs.ci, cg), b = ra.best;
      f.push({ s: 0, tab: true, t: 'Keeping the machine n years costs C − S(n) + cumulative maintenance.', x: 'Capital lost through resale falls per year as n grows; maintenance rises.' });
      f.push({ s: 1, avg: true, t: `Average annual cost: ${ra.rows.map(x => x.avg.toFixed(0)).join(', ')} → minimum ${b.avg.toFixed(0)} at n = ${b.n}.`, x: 'U-shape: falling capital share + rising maintenance share.' });
      f.push({ s: 2, marg: true, t: `Marginal cost of year 7 = 3000 + (2400 − 2000) = 3400 > A(6) = ${b.avg.toFixed(0)} → replace after ${b.n} years.`, x: 'While the next year costs less than the average, the average keeps falling.' });
      f.push({ s: 3, rd, t: `With r = ${(r * 100).toFixed(0)}%: W(n) = ${rd.rows.map(x => x.W.toFixed(0)).join(', ')} → replace after ${rd.best.n} years (W = ${rd.best.W.toFixed(1)}).`, x: 'Rule: replace when next year’s running cost R_{n+1} exceeds W(n).' });
      f.push({ s: 4, gr, t: `Expected bulb failures N_k: ${gr.Nk.slice(1, 9).map(v => v.toFixed(0)).join(', ')} … settling towards N₀/mean life = ${(D.bulbs.N / gr.life).toFixed(0)} per week (mean life ${gr.life.toFixed(2)} weeks).`, x: 'N_k = Σ p_j N_{k−j}: replacements fail again, so failures come in waves.' });
      f.push({ s: 5, gr, cmp: true, t: `Group every t weeks at $${cg}/bulb: ${gr.rows.map(x => `t=${x.t}: ${x.avg.toFixed(0)}`).join(', ')}. Individual: ${gr.indiv.toFixed(0)}/week → ${gr.best.avg < gr.indiv ? `group every ${gr.best.t} weeks` : 'individual replacement'}.`, x: 'Group replacement pays when its minimum weekly cost is below the individual cost.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), b = ra.best;
      if (fr.tab) {
        plot.table(ctx, 30, 20, [['n', 'maint.', 'cum. maint.', 'resale S(n)', 'C − S(n)', 'total TC(n)', 'average'], ...ra.rows.map(x => [x.n, x.m, x.cum, x.S, M.C - x.S, x.tc, x.avg.toFixed(1)])], { colW: [50, 90, 120, 120, 110, 120, 110], rowH: 40, head: true, size: 13, fill: (rr) => (rr > 0 && ra.rows[rr - 1].n === b.n ? VCS.rgba(GREEN, 0.2) : null) });
        head.innerHTML = '<span class="ht-pill">COST TABLE</span><span class="ht-pill b">C = 10,000</span><span class="ht-pill g">8 years</span>';
      } else if (fr.avg || fr.marg) {
        const L = 80, R = 920, T = 40, B = 360, X = n => L + (n - 0.5) / 8 * (R - L), Y = v => B - v / 6000 * (B - T), w = (R - L) / 8 * 0.6;
        axes(ctx, L, R, T, B, th);
        ra.rows.forEach(x => { const cap = (M.C - x.S) / x.n, mt = x.cum / x.n; ctx.save(); ctx.fillStyle = VCS.rgba(BLUE, 0.5); ctx.fillRect(X(x.n) - w / 2, Y(cap), w, B - Y(cap)); ctx.fillStyle = VCS.rgba(AMBER, 0.6); ctx.fillRect(X(x.n) - w / 2, Y(cap + mt), w, Y(cap) - Y(cap + mt)); ctx.restore(); plot.label(ctx, x.avg.toFixed(0), X(x.n), Y(x.avg) - 8, { size: 12, weight: 800, align: 'center', color: x.n === b.n ? GREEN : th.text }); plot.label(ctx, String(x.n), X(x.n), B + 18, { size: 12, align: 'center' }); });
        plot.line(ctx, ra.rows.map(x => [X(x.n), Y(x.avg)]), PURPLE, 2.5);
        if (fr.marg) { ra.rows.slice(1).forEach((x, k) => { const prev = ra.rows[k], mc = x.m + (prev.S - x.S); plot.circle(ctx, X(x.n), Y(mc), 7, RED, { fill: RED }); }); plot.label(ctx, '● marginal cost of year n (maintenance + resale lost)', 500, 30, { size: 12, weight: 700, color: RED }); }
        plot.label(ctx, '▮ capital lost per year (C − S)/n  ▮ maintenance per year Σm/n', L, B + 40, { size: 12, color: th.muted });
        [0, 2000, 4000, 6000].forEach(v => plot.label(ctx, String(v), L - 8, Y(v) + 4, { size: 11, align: 'right', color: th.muted }));
        head.innerHTML = `<span class="ht-pill">${fr.marg ? 'MARGINAL RULE' : 'AVERAGE COST'}</span><span class="ht-pill b">min at n = ${b.n}</span><span class="ht-pill g">Rs ${b.avg.toFixed(0)}/yr</span>`;
      } else if (fr.rd) {
        const rd = fr.rd, L = 80, R = 920, T = 40, B = 360, X = n => L + (n - 0.5) / 7 * (R - L), mx = Math.max(...rd.rows.map(x => Math.max(x.W, x.R))), Y = v => B - v / mx * (B - T);
        axes(ctx, L, R, T, B, th);
        plot.line(ctx, rd.rows.map(x => [X(x.n), Y(x.W)]), PURPLE, 3); rd.rows.forEach(x => { plot.circle(ctx, X(x.n), Y(x.W), x.n === rd.best.n ? 8 : 5, x.n === rd.best.n ? GREEN : PURPLE, { fill: x.n === rd.best.n ? GREEN : PURPLE }); plot.label(ctx, x.W.toFixed(0), X(x.n), Y(x.W) - 12, { size: 12, weight: 700, align: 'center' }); ctx.save(); ctx.fillStyle = VCS.rgba(AMBER, 0.35); ctx.fillRect(X(x.n) - 18, Y(x.R), 36, B - Y(x.R)); ctx.restore(); plot.label(ctx, String(x.n), X(x.n), B + 18, { size: 12, align: 'center' }); });
        plot.label(ctx, '— W(n) weighted average annual cost   ▮ running cost R_n', L, T - 10, { size: 12, weight: 700, color: th.muted });
        head.innerHTML = `<span class="ht-pill">DISCOUNTED</span><span class="ht-pill b">r = ${(r * 100).toFixed(0)}%</span><span class="ht-pill g">replace at ${rd.best.n}</span>`;
      } else if (fr.gr && !fr.cmp) {
        const N = fr.gr.Nk.slice(1, 9), L = 80, R = 920, T = 40, B = 360, X = k => L + (k + 0.5) / N.length * (R - L), Y = v => B - v / 420 * (B - T), lvl = D.bulbs.N / fr.gr.life;
        axes(ctx, L, R, T, B, th);
        N.forEach((v, k) => { ctx.save(); ctx.fillStyle = VCS.rgba(RED, 0.55); ctx.fillRect(X(k) - 30, Y(v), 60, B - Y(v)); ctx.restore(); plot.label(ctx, v.toFixed(0), X(k), Y(v) - 8, { size: 12, weight: 800, align: 'center' }); plot.label(ctx, `week ${k + 1}`, X(k), B + 18, { size: 12, align: 'center' }); });
        plot.line(ctx, [[L, Y(lvl)], [R, Y(lvl)]], PURPLE, 2, [6, 4]); plot.label(ctx, `N₀ / mean life = ${lvl.toFixed(0)}`, R, Y(lvl) - 8, { size: 13, weight: 800, align: 'right', color: PURPLE });
        head.innerHTML = `<span class="ht-pill">FAILURES</span><span class="ht-pill b">1,000 bulbs</span><span class="ht-pill g">mean life ${fr.gr.life.toFixed(2)}</span>`;
      } else if (fr.cmp) {
        const rows = fr.gr.rows, L = 80, R = 920, T = 40, B = 360, X = t => L + (t - 0.5) / rows.length * (R - L), mx = Math.max(...rows.map(x => x.avg), fr.gr.indiv) * 1.1, Y = v => B - v / mx * (B - T);
        axes(ctx, L, R, T, B, th);
        rows.forEach(x => { const best = x.t === fr.gr.best.t; ctx.save(); ctx.fillStyle = VCS.rgba(best ? GREEN : BLUE, best ? 0.7 : 0.45); ctx.fillRect(X(x.t) - 30, Y(x.avg), 60, B - Y(x.avg)); ctx.restore(); plot.label(ctx, x.avg.toFixed(0), X(x.t), Y(x.avg) - 8, { size: 12, weight: 800, align: 'center' }); plot.label(ctx, `every ${x.t}`, X(x.t), B + 18, { size: 12, align: 'center' }); });
        plot.line(ctx, [[L, Y(fr.gr.indiv)], [R, Y(fr.gr.indiv)]], RED, 2.5, [6, 4]); plot.label(ctx, `- - individual replacement only: ${fr.gr.indiv.toFixed(0)} $/week`, R, T - 12, { size: 13, weight: 800, align: 'right', color: RED });
        plot.label(ctx, 'group interval (weeks)', (L + R) / 2, B + 38, { size: 12, align: 'center', color: th.muted });
        head.innerHTML = `<span class="ht-pill">GROUP vs INDIVIDUAL</span><span class="ht-pill b">$${cg}/bulb group</span><span class="ht-pill g">${fr.gr.best.avg < fr.gr.indiv ? 'group every ' + fr.gr.best.t : 'individual'}</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'interest rate r', 0, 0.5, 0.05, r, v => { r = Math.round(v * 100) / 100; kit.setFrames(build(), true); }, v => `${Math.round(v * 100)}%`);
    kit.slider(ctrl, 'group price per bulb ($)', 0.1, 2, 0.1, cg, v => { cg = Math.round(v * 10) / 10; kit.setFrames(build(), true); }, v => `$${(+v).toFixed(1)}`);
    return { frames: build(), render };
  });
})();
