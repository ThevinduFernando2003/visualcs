/* VisualCS simulation — economic foundations: a bowed-out PPF with a movable point and its opportunity cost, efficient/inefficient/unattainable points and growth, comparative advantage with two linear PPFs, economic systems, and a waterfall from revenue to accounting and economic profit (all computed by VCS.econ) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('economic-foundations', function (kit) {
    const E = VCS.econ, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Production possibility frontier, comparative advantage and economic profit');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    let x = 40; const rs = v => 'Rs. ' + Math.round(v).toLocaleString('en');
    const box = (x0, y0, w, h, xh, yh) => ({ X: v => x0 + v / xh * w, Y: v => y0 + h - v / yh * h, x0, y0, w, h });
    function axes(ctx, b, xl, yl, xt, yt) { const th = plot.theme(); plot.line(ctx, [[b.x0, b.y0 + b.h], [b.x0 + b.w, b.y0 + b.h]], th.axis, 1.2); plot.line(ctx, [[b.x0, b.y0], [b.x0, b.y0 + b.h]], th.axis, 1.2); plot.label(ctx, xl, b.x0 + b.w, b.y0 + b.h + 28, { size: 12, weight: 800, align: 'right' }); plot.label(ctx, yl, b.x0, b.y0 - 8, { size: 12, weight: 800 }); (xt || []).forEach(v => plot.label(ctx, String(v), b.X(v), b.y0 + b.h + 14, { size: 10, align: 'center', color: th.muted })); (yt || []).forEach(v => plot.label(ctx, String(v), b.x0 - 6, b.Y(v) + 4, { size: 10, align: 'right', color: th.muted })); }
    const curve = (ctx, b, g, col, w = 2.8) => plot.line(ctx, [...Array(101)].map((_, k) => [b.X(k * g), b.Y(E.PPF.y(k * g, g))]), col, w);
    const dot = (ctx, px, py, col, r = 7) => { ctx.save(); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(px, py, r, 0, 7); ctx.fill(); ctx.restore(); };
    const side = (ctx, lines, col, x0 = 560) => lines.forEach((s, q) => plot.label(ctx, s, x0, 50 + q * 27, { size: 13.5, weight: q ? 600 : 800, mono: q > 0, color: q ? plot.theme().text : col }));
    function build() {
      return [
        { s: 0, ph: 'ppf', t: 'The production possibility frontier', x: 'Every point on the curve uses all resources efficiently. To get more food the country must give up machines — the curve slopes down.' },
        { s: 1, ph: 'oc', t: `Opportunity cost at food = ${x}`, x: 'The slope at the point is the opportunity cost of one more unit of food. Move the slider right: each extra unit of food costs more machines — increasing opportunity cost.' },
        { s: 2, ph: 'pts', t: 'Efficient, inefficient, unattainable — and growth', x: 'Inside the curve resources are idle or wasted; outside is out of reach. New technology or more resources shift the frontier outward (dashed), making the outside point attainable.' },
        { s: 3, ph: 'ca', t: 'Comparative advantage', x: 'A’s straight PPF: 6 shirts or 3 phones; B’s: 4 or 4. A shirt costs A half a phone but costs B a whole phone, so A specialises in shirts and B in phones. Together they make more of both.' },
        { s: 4, ph: 'sys', t: 'Economic systems', x: 'Who answers what, how and for whom? Markets use prices, command economies use plans, mixed economies combine them.' },
        { s: 5, ph: 'profit', t: 'Accounting profit vs economic profit', x: 'Subtract explicit costs from revenue for accounting profit; subtract the owner’s forgone rent, interest and salary as well for economic profit.', end: true }
      ];
    }
    function draw(i, fr, t) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), b = box(70, 30, 400, 320, 130, 100);
      head.innerHTML = `<span class="ht-pill">food = ${x}, machines = ${E.PPF.y(x).toFixed(1)}</span><span class="ht-pill b">opportunity cost ${E.oppCost(x).toFixed(2)} machines/food</span><span class="ht-pill g">economic profit ${rs(E.profits().economic)}</span>`;
      if (fr.ph === 'ppf' || fr.ph === 'oc') {
        axes(ctx, b, 'food', 'machines', [0, 50, 100], [0, 40, 80]); ctx.save(); ctx.fillStyle = VCS.rgba(GREEN, 0.08); ctx.beginPath(); ctx.moveTo(b.X(0), b.Y(0)); for (let k = 0; k <= 100; k++) ctx.lineTo(b.X(k), b.Y(E.PPF.y(k))); ctx.closePath(); ctx.fill(); ctx.restore(); curve(ctx, b, 1, BLUE);
        const y = E.PPF.y(x), s = E.oppCost(x); dot(ctx, b.X(x), b.Y(y), PURPLE);
        if (fr.ph === 'oc') { plot.line(ctx, [[b.X(x - 15), b.Y(y + 15 * s)], [b.X(x + 15), b.Y(y - 15 * s)]], AMBER, 2.4); [[20, 40], [80, 90]].forEach(([a, c2]) => { plot.line(ctx, [[b.X(a), b.Y(E.PPF.y(a))], [b.X(a), b.Y(E.PPF.y(c2))], [b.X(c2), b.Y(E.PPF.y(c2))]], VCS.rgba(RED, 0.7), 1.6, [4, 3]); }); }
        side(ctx, fr.ph === 'oc' ? ['Opportunity cost', `at food ${x}: −dy/dx = ${s.toFixed(2)}`, `20 → 40 food: −${(E.PPF.y(20) - E.PPF.y(40)).toFixed(1)} machines`, `80 → 90 food: −${(E.PPF.y(80) - E.PPF.y(90)).toFixed(1)} machines`, '', 'the curve gets steeper:', 'increasing opportunity cost'] : ['The PPF', 'all food: 100', 'all machines: 80', `point: (${x}, ${y.toFixed(1)})`, 'shaded: attainable'], fr.ph === 'oc' ? AMBER : BLUE);
        calc.textContent = `machines = 80√(1 − (food/100)²) · at food ${x}: ${y.toFixed(2)} machines`; return;
      }
      if (fr.ph === 'pts') {
        axes(ctx, b, 'food', 'machines', [0, 50, 100], [0, 40, 80]); curve(ctx, b, 1, BLUE); if (t > 0.3) curve(ctx, b, 1.2, VCS.rgba(GREEN, 0.8), 2);
        [[40, 40, AMBER, 'inefficient'], [60, 64, BLUE, 'efficient'], [90, 60, RED, 'unattainable → attainable after growth']].forEach(([px, py, col, l]) => { dot(ctx, b.X(px), b.Y(py), col); plot.label(ctx, `(${px}, ${py}) ${l}`, b.X(px) + 10, b.Y(py) - 8, { size: 11.5, weight: 800, color: col, bg: th.surface }); });
        side(ctx, ['Classification', `(40, 40): ${E.classify(40, 40)}`, `(60, 64): ${E.classify(60, 64)}`, `(90, 60): ${E.classify(90, 60)}`, `after 20 % growth: ${E.classify(90, 60, 1.2)}`], PURPLE);
        calc.textContent = 'dashed green: the frontier after technology improves by 20 %'; return;
      }
      if (fr.ph === 'ca') {
        const c = box(70, 30, 360, 320, 7, 5); axes(ctx, c, 'shirts', 'phones', [0, 2, 4, 6], [0, 2, 4]); plot.line(ctx, [[c.X(6), c.Y(0)], [c.X(0), c.Y(3)]], BLUE, 2.8); plot.line(ctx, [[c.X(4), c.Y(0)], [c.X(0), c.Y(4)]], RED, 2.8);
        plot.label(ctx, 'A', c.X(4.6), c.Y(0.9), { size: 14, weight: 800, color: BLUE }); plot.label(ctx, 'B', c.X(1.2), c.Y(3.1), { size: 14, weight: 800, color: RED });
        const ca = E.comparative(), rows = [['', 'shirt costs', 'phone costs', 'specialise'], ['A', `${ca.ocA.shirt} phone`, `${ca.ocA.phone} shirts`, 'shirts'], ['B', `${ca.ocB.shirt} phone`, `${ca.ocB.phone} shirt`, 'phones']];
        plot.table(ctx, 500, 40, rows, { colW: [60, 130, 130, 120], rowH: 36, head: true, size: 13 });
        plot.label(ctx, `split days: ${ca.noTrade.shirts} shirts + ${ca.noTrade.phones} phones`, 500, 190, { size: 14, mono: true }); plot.label(ctx, `specialised: ${ca.specialise.shirts} shirts + ${ca.specialise.phones} phones`, 500, 220, { size: 14, mono: true, weight: 800, color: GREEN });
        calc.textContent = 'gain from specialisation: +1 shirt and +0.5 phone per day; trade at 1 shirt for between 0.5 and 1 phone benefits both'; return;
      }
      if (fr.ph === 'sys') {
        const rows = [['question', 'market', 'command', 'mixed'], ['What to produce?', 'consumer demand', 'state plan', 'demand + policy'], ['How?', 'firms minimise cost', 'planners assign', 'firms + regulation'], ['For whom?', 'ability to pay', 'state allocation', 'markets + welfare'], ['Who owns?', 'private', 'state', 'both'], ['Example', 'mostly US', 'former USSR', 'Sri Lanka, UK']];
        plot.table(ctx, 70, 40, rows, { colW: [200, 220, 200, 220], rowH: 46, head: true, size: 13.5 }); calc.textContent = 'every real economy is mixed to some degree'; return;
      }
      const p = E.profits(), steps = [['Revenue', 1000000, BLUE], ...p.explicitItems.map(([n, v]) => [n, -v, AMBER]), ['Accounting profit', p.accounting, GREEN], ...p.implicitItems.map(([n, v]) => [n, -v, RED]), ['Economic profit', p.economic, PURPLE]];
      const n = steps.length, bw = 880 / n, Y = v => 350 - v / 1000000 * 300; let level = 0;
      steps.forEach(([nm, v, col], k) => { const total = nm === 'Revenue' || nm.includes('profit'), top = total ? v : level, bot = total ? 0 : level + v; ctx.save(); ctx.fillStyle = VCS.rgba(col, 0.8); ctx.fillRect(60 + k * bw + 4, Y(Math.max(top, bot)), bw - 8, Math.abs(Y(top) - Y(bot))); ctx.restore(); if (!total) level += v; else level = v; plot.label(ctx, nm, 60 + k * bw + bw / 2, 368 + (k % 2) * 14, { size: 9.5, align: 'center', weight: 700 }); plot.label(ctx, (v / 1000).toFixed(0) + 'k', 60 + k * bw + bw / 2, Y(Math.max(top, bot)) - 4, { size: 10, align: 'center', weight: 800, color: col }); });
      calc.textContent = `accounting profit ${rs(p.accounting)} · implicit costs ${rs(p.implicit)} · economic profit ${rs(p.economic)}`;
    }
    function render(i, fr, o) { plot.animate(C, o && o.animate && fr.ph === 'pts', 2000, tt => draw(i, fr, tt)); }
    kit.slider(ctrl, 'units of food produced', 5, 95, 5, x, v => { x = v; kit.setFrames(build(), true); }, v => String(v));
    return { frames: build(), render };
  });
})();
