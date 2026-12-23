/* VisualCS simulation — market structures: a price-taking firm choosing output at a chosen market price, its shutdown/break-even points and supply curve, monopoly MR = MC with deadweight loss, monopolistic competition moving to long-run tangency, Cournot best responses converging, and the collusion payoff matrix (all computed by VCS.mstruct) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('market-structures', function (kit) {
    const S = VCS.mstruct, F = S.F, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Price and output under perfect competition, monopoly, monopolistic competition and oligopoly');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    let P = 40; const f2 = v => (+v.toFixed(2)).toLocaleString('en');
    const box = (x0, y0, w, h, xh, yh) => ({ X: v => x0 + v / xh * w, Y: v => y0 + h - Math.max(0, Math.min(yh, v)) / yh * h, x0, y0, w, h, xh, yh });
    function axes(ctx, b, xl, yl, xt, yt) { const th = plot.theme(); plot.line(ctx, [[b.x0, b.y0 + b.h], [b.x0 + b.w, b.y0 + b.h]], th.axis, 1.2); plot.line(ctx, [[b.x0, b.y0], [b.x0, b.y0 + b.h]], th.axis, 1.2); plot.label(ctx, xl, b.x0 + b.w, b.y0 + b.h + 28, { size: 12, weight: 800, align: 'right' }); plot.label(ctx, yl, b.x0, b.y0 - 8, { size: 12, weight: 800 }); xt.forEach(v => plot.label(ctx, String(v), b.X(v), b.y0 + b.h + 14, { size: 10, align: 'center', color: th.muted })); yt.forEach(v => plot.label(ctx, String(v), b.x0 - 6, b.Y(v) + 4, { size: 10, align: 'right', color: th.muted })); }
    const fn = (ctx, b, f, col, lab, x0 = 0.5, w = 2.6, x1) => { const pts = []; const xe = x1 || b.xh; for (let k = 0; k <= 200; k++) { const x = x0 + (xe - x0) * k / 200, y = f(x); if (y >= 0 && y <= b.yh) pts.push([b.X(x), b.Y(y)]); } plot.line(ctx, pts, col, w); if (lab && pts.length) plot.label(ctx, lab, pts[pts.length - 1][0] + 4, pts[pts.length - 1][1] + 4, { size: 12, weight: 800, color: col }); };
    const rect = (ctx, b, x0, y0, x1, y1, col) => { ctx.save(); ctx.fillStyle = col; ctx.fillRect(b.X(x0), b.Y(Math.max(y0, y1)), b.X(x1) - b.X(x0), Math.abs(b.Y(y0) - b.Y(y1))); ctx.restore(); };
    const dot = (ctx, x, y, col) => { ctx.save(); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.fill(); ctx.restore(); };
    const side = (ctx, ls, col) => ls.forEach((s, k) => plot.label(ctx, s, 600, 50 + k * 27, { size: 13.5, weight: k ? 600 : 800, mono: k > 0, color: k ? plot.theme().text : col }));
    function build() {
      return [
        { s: 0, ph: 'pc', t: `Price taker at P = ${P}`, x: 'The firm faces a horizontal demand at the market price (P = MR). It produces where P = MC. The shaded rectangle is profit (green) or loss (red): (P − ATC) × q.' },
        { s: 1, ph: 'supply', t: 'Shutdown, break-even and the supply curve', x: 'Below minimum AVC (10) the firm shuts down; between 10 and minimum ATC (25.81) it loses money but covers variable costs; above 25.81 it profits. Its supply curve is MC above the shutdown point. In the long run entry pushes P to 25.81.' },
        { s: 2, ph: 'mono', t: 'Monopoly: MR = MC', x: 'Market demand P = 100 − Q, MR = 100 − 2Q, MC = 20. The monopolist sells 40 at 60 (profit rectangle). Competition would sell 80 at 20; the grey triangle is the deadweight loss.' },
        { s: 3, ph: 'mc', t: 'Monopolistic competition: from profit to tangency', x: 'A café first faces strong demand and earns profit (green). New cafés take customers and shift its demand down until it just touches the ATC curve: zero profit, price above MC, output below the minimum-ATC level (excess capacity).' },
        { s: 4, ph: 'cournot', t: 'Cournot duopoly: best responses converge', x: 'Each firm’s best output is (80 − rival’s output)/2. Alternating best responses zig-zag to the Nash equilibrium where the lines cross: 26.7 each, price 46.7.' },
        { s: 5, ph: 'pd', t: 'Collusion is a prisoner’s dilemma', x: 'Colluding (20 each) gives 800 each, but whatever the rival does, producing 26.7 pays more — so both cheat and end at the Cournot 711 each.', end: true }
      ];
    }
    function draw(i, fr, t) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill">market price ${P}</span><span class="ht-pill r">monopoly 40 at 60</span><span class="ht-pill b">Cournot 53.3 at 46.7</span><span class="ht-pill g">competition 80 at 20</span>`;
      if (fr.ph === 'pc' || fr.ph === 'supply') {
        const b = box(70, 30, 460, 320, 30, 70); axes(ctx, b, 'firm output q', 'price, cost', [0, 10, 20, 30], [0, 20, 40, 60]); const c = S.competitive(P);
        if (fr.ph === 'pc' && !c.shut) rect(ctx, b, 0, P, c.q, c.atc, VCS.rgba(c.profit >= 0 ? GREEN : RED, 0.25));
        fn(ctx, b, F.ATC, PURPLE, 'ATC', 3); fn(ctx, b, F.AVC, AMBER, 'AVC', 0.5); fn(ctx, b, F.MC, RED, 'MC', 0.5);
        if (fr.ph === 'pc') { plot.line(ctx, [[b.X(0), b.Y(P)], [b.X(30), b.Y(P)]], BLUE, 2.6); plot.label(ctx, 'P = MR = AR', b.X(24), b.Y(P) - 6, { size: 12, weight: 800, color: BLUE }); if (!c.shut) dot(ctx, b.X(c.q), b.Y(P), BLUE); side(ctx, ['Price taker', c.shut ? 'P < min AVC → shut down' : `P = MC at q = ${f2(c.q)}`, c.shut ? 'loss = fixed cost 200' : `ATC = ${f2(c.atc)}`, `profit = ${f2(c.profit)}`, '', 'shutdown price 10', 'break-even price 25.81'], BLUE); calc.textContent = c.shut ? 'producing nothing loses only the fixed cost' : `profit = (P − ATC) × q = (${P} − ${f2(c.atc)}) × ${f2(c.q)}`; return; }
        const sd = S.shutdownPrice(), be = S.breakEvenPrice(); fn(ctx, b, F.MC, GREEN, '', sd.q, 5); dot(ctx, b.X(sd.q), b.Y(sd.P), AMBER); dot(ctx, b.X(be.q), b.Y(be.P), PURPLE); plot.label(ctx, 'shutdown (min AVC)', b.X(sd.q) + 8, b.Y(sd.P) + 16, { size: 11, weight: 800, color: AMBER, bg: th.surface }); plot.label(ctx, 'break-even (min ATC)', b.X(be.q) + 8, b.Y(be.P) + 4, { size: 11, weight: 800, color: PURPLE, bg: th.surface });
        side(ctx, ['Short-run supply = MC above min AVC', `P < ${f2(sd.P)}: shut down`, `${f2(sd.P)} ≤ P < ${f2(be.P)}: produce at a loss`, `P > ${f2(be.P)}: economic profit`, '', 'long run: entry/exit until', `P = min ATC = ${f2(be.P)}`], GREEN); calc.textContent = 'thick green: the firm’s short-run supply curve'; return;
      }
      if (fr.ph === 'mono') {
        const b = box(70, 30, 460, 320, 100, 100), m = S.monopoly(); rect(ctx, b, 0, m.Pm, m.Qm, 20, VCS.rgba(GREEN, 0.25)); ctx.save(); ctx.fillStyle = VCS.rgba(GREY, 0.45); ctx.beginPath(); ctx.moveTo(b.X(m.Qm), b.Y(m.Pm)); ctx.lineTo(b.X(m.Qc), b.Y(20)); ctx.lineTo(b.X(m.Qm), b.Y(20)); ctx.closePath(); ctx.fill(); ctx.restore();
        axes(ctx, b, 'quantity', 'price', [0, 20, 40, 60, 80, 100], [0, 20, 40, 60, 80, 100]); fn(ctx, b, Q => 100 - Q, BLUE, 'D', 0); fn(ctx, b, Q => 100 - 2 * Q, AMBER, 'MR', 0, 2.4, 50); fn(ctx, b, () => 20, RED, 'MC', 0); dot(ctx, b.X(m.Qm), b.Y(m.Pm), PURPLE); dot(ctx, b.X(m.Qc), b.Y(m.Pc), GREEN); plot.line(ctx, [[b.X(m.Qm), b.Y(m.Pm)], [b.X(m.Qm), b.Y(0)]], GREY, 1, [4, 3]);
        side(ctx, ['Monopoly', `MR = MC → Q = ${f2(m.Qm)}, P = ${f2(m.Pm)}`, `profit = ${f2(m.profit)}`, `competitive Q = ${f2(m.Qc)}, P = ${f2(m.Pc)}`, `CS: ${f2(m.CSc)} → ${f2(m.CSm)}`, `deadweight loss ${f2(m.DWL)}`, `Lerner index ${f2(m.lerner)}`], PURPLE); calc.textContent = 'MR = 100 − 2Q lies below demand: selling one more unit means lowering the price on all units'; return;
      }
      if (fr.ph === 'mc') {
        const b = box(70, 30, 460, 320, 60, 70), A = 60 - (60 - S.longRunA()) * Math.min(1, t * 1.2), s = S.monoComp(A); axes(ctx, b, 'firm output q', 'price, cost', [0, 20, 40, 60], [0, 20, 40, 60]); fn(ctx, b, S.MCATC, PURPLE, 'ATC', 5); fn(ctx, b, S.MCMC, RED, 'MC', 0.5); fn(ctx, b, q => A - 0.5 * q, BLUE, 'd', 0); fn(ctx, b, q => A - q, AMBER, 'mr', 0, 2, A);
        if (s.profit > 1) rect(ctx, b, 0, s.P, s.q, s.atc, VCS.rgba(GREEN, 0.25)); dot(ctx, b.X(s.q), b.Y(s.P), PURPLE); plot.line(ctx, [[b.X(34.6), b.Y(S.MCATC(34.6))], [b.X(34.6), b.Y(0)]], GREY, 1, [4, 3]); plot.label(ctx, 'min ATC', b.X(34.6) + 4, b.Y(4), { size: 11, color: th.muted });
        side(ctx, ['Monopolistic competitor', `demand intercept A = ${f2(A)}`, `q = ${f2(s.q)}, P = ${f2(s.P)}`, `ATC = ${f2(s.atc)}`, `profit = ${f2(s.profit)}`, s.profit < 1 ? 'long run: tangency, zero profit' : 'entry continues…', `excess capacity: ${f2(34.6 - s.q)} units`], BLUE); calc.textContent = 'entry shifts each firm’s demand down until P = ATC at the profit-maximising output'; return;
      }
      if (fr.ph === 'cournot') {
        const b = box(70, 30, 360, 320, 80, 80), c = S.cournot(8), n = Math.max(2, Math.ceil(t * c.path.length)); axes(ctx, b, 'q₁', 'q₂', [0, 20, 40, 60, 80], [0, 20, 40, 60, 80]); plot.line(ctx, [[b.X(40), b.Y(0)], [b.X(0), b.Y(80)]], BLUE, 2.4); plot.line(ctx, [[b.X(0), b.Y(40)], [b.X(80), b.Y(0)]], RED, 2.4); plot.label(ctx, 'firm 1 best response', b.X(4), b.Y(74), { size: 11, weight: 800, color: BLUE }); plot.label(ctx, 'firm 2 best response', b.X(52), b.Y(18), { size: 11, weight: 800, color: RED });
        plot.line(ctx, c.path.slice(0, n).map(([a, d]) => [b.X(a), b.Y(d)]), AMBER, 2); dot(ctx, b.X(80 / 3), b.Y(80 / 3), PURPLE);
        side(ctx, ['Cournot duopoly', 'P = 100 − (q₁ + q₂), MC = 20', 'qᵢ = (80 − qⱼ)/2', `equilibrium q₁ = q₂ = ${f2(80 / 3)}`, `Q = ${f2(160 / 3)}, P = ${f2(100 - 160 / 3)}`, `profit each ${f2(S.cournot().profitEach)}`, '', 'monopoly 40 · competition 80'], PURPLE); calc.textContent = `after ${Math.floor(n / 2)} rounds: (${f2(c.path[n - 1][0])}, ${f2(c.path[n - 1][1])})`; return;
      }
      const d = S.dilemma(), rows = [['', 'firm 2: 20 (collude)', 'firm 2: 26.7 (cheat)'], ['firm 1: 20 (collude)', `${f2(d.LL[0])}, ${f2(d.LL[1])}`, `${f2(d.LH[0])}, ${f2(d.LH[1])}`], ['firm 1: 26.7 (cheat)', `${f2(d.HL[0])}, ${f2(d.HL[1])}`, `${f2(d.HH[0])}, ${f2(d.HH[1])}`]];
      plot.table(ctx, 80, 60, rows, { colW: [220, 240, 240], rowH: 60, head: true, size: 14, fill: (r, c) => (r === 2 && c === 2 ? VCS.rgba(RED, 0.18) : r === 1 && c === 1 ? VCS.rgba(GREEN, 0.18) : null) });
      plot.label(ctx, 'green: best for both together · red: Nash equilibrium (each cheats whatever the other does)', 80, 290, { size: 13, color: th.muted });
      calc.textContent = 'cheating raises a firm’s profit from 800 to 889 if the rival colludes, and from 667 to 711 if it cheats — a dominant strategy';
    }
    function render(i, fr, o) { plot.animate(C, o && o.animate && (fr.ph === 'mc' || fr.ph === 'cournot'), 2600, tt => draw(i, fr, tt)); }
    kit.slider(ctrl, 'market price P', 5, 60, 1, P, v => { P = v; kit.setFrames(build(), true); }, v => String(v));
    return { frames: build(), render };
  });
})();
