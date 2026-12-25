/* VisualCS simulation — employment law and social security: a weekly rota against the 8 h / 45 h limits, earnings split into EPF, ETF, take-home and employer cost (slider: earnings), EPF balance growth with interest, gratuity by years of service (slider: years), and late-payment surcharges, from VCS.hrm */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('employment-law-epf-etf', function (kit) {
    const H = VCS.hrm, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Employment law: EPF, ETF and gratuity');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed';
    let earn = 150000, years = 12;
    const fmt = v => Math.round(v).toLocaleString('en');
    const box = (ctx, x, y, w, h, c, t, s, th, a = 0.12) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, a); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h); ctx.restore(); plot.label(ctx, t, x + w / 2, y + (s ? h / 2 - 2 : h / 2 + 5), { size: 13, weight: 800, align: 'center', color: th.text }); if (s) plot.label(ctx, s, x + w / 2, y + h / 2 + 16, { size: 11, align: 'center', color: th.muted }); };
    function build() {
      const f = [], good = [8, 8, 8, 8, 8, 5], bad = [9, 8, 8, 8, 8, 4];
      f.push({ s: 0, kind: 'sec', t: 'Social security: an income that replaces earnings interrupted by retirement, incapacity or death — EPF, ETF and gratuity', x: 'Hours and holidays come from the Shop and Office Employees Act.' });
      [[good, 'Five 8-hour days + a 5-hour Saturday'], [bad, 'A 9-hour Monday, same 45-hour week']].forEach(([d, n], k) => { const r = H.hoursOk(d); f.push({ s: 1, kind: 'rota', d, r, t: `${n}: max ${r.maxDay} h/day, ${r.week} h/week → ${r.ok ? 'within limits' : 'breaks the 8-hour daily limit'}`, x: 'Plus one whole and one half-holiday a week; public holiday → substitute day or double pay; Poya → 1.5×.' }); });
      const c = H.contrib(earn);
      f.push({ s: 2, kind: 'split', c, t: `${fmt(earn)}: employee EPF 8 % = ${fmt(c.epfEe)}, employer EPF 12 % = ${fmt(c.epfEr)}, ETF 3 % = ${fmt(c.etf)} → take-home ${fmt(c.takeHome)}, employer cost ${fmt(c.cost)}`, x: 'Contributions are on total earnings, including allowances.' });
      const bals = Array.from({ length: 21 }, (_, y) => H.epfBalance(earn, y));
      f.push({ s: 3, kind: 'grow', bals, t: `EPF balance at 2.5 %: 10 years → ${fmt(bals[10])}; 20 years → ${fmt(bals[20])}`, x: 'Interest is credited on the 31 December balance; refund on retirement, incapacity, migration and other events.' });
      const g = H.gratuity(years, earn);
      f.push({ s: 4, kind: 'grat', g, t: years < 5 ? `${years} years: no gratuity (minimum five completed years)` : `Gratuity = ${fmt(earn)} / 2 × ${years} = ${fmt(g)}, due within 30 days`, x: 'Daily-rated workers: 14 days’ wage per year of service.' });
      f.push({ s: 5, kind: 'sur', g, t: `Late gratuity surcharges on ${fmt(g)}: ${[1, 2, 5, 9, 14].map(m => `${m} mo → ${Math.round(H.surcharge(m) * 100)} %`).join(', ')}`, x: 'Paying on time is far cheaper than paying late.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'sec') {
        [['EPF', 'Act No. 15 of 1958 · employee 8 % + employer 12 %', BLUE], ['ETF', 'Act No. 46 of 1980 · employer 3 %', GREEN], ['Gratuity', 'Act No. 12 of 1983 · ≥ 5 years', AMBER]].forEach(([n, s, c], k) => box(ctx, 40 + k * 315, 70, 290, 130, c, n, s, th));
        box(ctx, 140, 250, 720, 110, PURPLE, 'Shop and Office Employees Act No. 19 of 1954', 'hours · meal intervals · weekly, public, Poya and annual holidays', th, 0.08);
        head.innerHTML = '<span class="ht-pill">SOCIAL SECURITY</span><span class="ht-pill b">3 schemes</span><span class="ht-pill g">+ work-time rules</span>';
      } else if (fr.kind === 'rota') {
        const dn = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], sy = h => 340 - h * 30;
        plot.line(ctx, [[80, sy(8)], [700, sy(8)]], RED, 2, [6, 4]); plot.label(ctx, '8 h limit', 705, sy(8) + 4, { size: 12, color: RED });
        fr.d.forEach((h, k) => { const x = 100 + k * 100; ctx.save(); ctx.fillStyle = VCS.rgba(h > 8 ? RED : BLUE, 0.6); ctx.fillRect(x, sy(h), 60, h * 30); ctx.restore(); plot.label(ctx, String(h), x + 30, sy(h) - 8, { size: 13, weight: 800, align: 'center', color: th.text }); plot.label(ctx, dn[k], x + 30, 362, { size: 12, align: 'center', color: th.muted }); });
        plot.label(ctx, `week ${fr.r.week} / 45 h`, 860, 140, { size: 18, weight: 800, align: 'center', color: fr.r.week <= 45 ? GREEN : RED });
        plot.label(ctx, fr.r.ok ? 'compliant' : 'not compliant', 860, 180, { size: 16, weight: 800, align: 'center', color: fr.r.ok ? GREEN : RED });
        head.innerHTML = `<span class="ht-pill">HOURS</span><span class="ht-pill b">max ${fr.r.maxDay} h/day</span><span class="ht-pill g">${fr.r.ok ? 'ok' : 'breach'}</span>`;
      } else if (fr.kind === 'split') {
        const c = fr.c, sc = 760 / c.cost, x0 = 120;
        const seg = (y, parts) => { let x = x0; parts.forEach(([v, col, n]) => { const w = v * sc; ctx.save(); ctx.fillStyle = VCS.rgba(col, 0.6); ctx.fillRect(x, y, w, 60); ctx.restore(); if (w > 60) { plot.label(ctx, n, x + w / 2, y + 26, { size: 12, weight: 800, align: 'center', color: th.text }); plot.label(ctx, fmt(v), x + w / 2, y + 44, { size: 11, align: 'center', color: th.text }); } x += w; }); };
        plot.label(ctx, 'employee', x0 - 10, 125, { size: 12, align: 'right', color: th.muted }); seg(90, [[c.takeHome, BLUE, 'take-home 92 %'], [c.epfEe, PURPLE, 'EPF 8 %']]);
        plot.label(ctx, 'employer', x0 - 10, 245, { size: 12, align: 'right', color: th.muted }); seg(210, [[earn, BLUE, 'earnings'], [c.epfEr, AMBER, 'EPF 12 %'], [c.etf, GREEN, 'ETF 3 %']]);
        plot.label(ctx, `into EPF each month: ${fmt(c.epf)} (20 %) · employer cost ${fmt(c.cost)} (115 %)`, 500, 340, { size: 14, weight: 800, align: 'center', color: th.text });
        head.innerHTML = `<span class="ht-pill">CONTRIBUTIONS</span><span class="ht-pill b">EPF ${fmt(c.epf)}</span><span class="ht-pill g">ETF ${fmt(c.etf)}</span>`;
      } else if (fr.kind === 'grow') {
        const mx = fr.bals[20], x0 = 100, x1 = 920, sx = y => x0 + y / 20 * (x1 - x0), sy = v => 370 - v / mx * 300;
        plot.line(ctx, [[x0, 370], [x1, 370]], th.axis, 1.5); plot.line(ctx, [[x0, 370], [x0, 60]], th.axis, 1.5);
        plot.line(ctx, fr.bals.map((v, y) => [sx(y), sy(earn * 0.2 * 12 * y)]), PURPLE, 2, [6, 4]);
        plot.line(ctx, fr.bals.map((v, y) => [sx(y), sy(v)]), BLUE, 3);
        for (let y = 0; y <= 20; y += 5) plot.label(ctx, `${y} y`, sx(y), 390, { size: 11, align: 'center', color: th.muted });
        plot.circle(ctx, sx(10), sy(fr.bals[10]), 6, BLUE, { fill: BLUE }); plot.label(ctx, fmt(fr.bals[10]), sx(10), sy(fr.bals[10]) - 14, { size: 13, weight: 800, align: 'center', color: BLUE });
        plot.label(ctx, '— balance with 2.5 % interest', 130, 80, { size: 12, color: BLUE }); plot.label(ctx, '- - contributions only', 130, 100, { size: 12, color: PURPLE });
        head.innerHTML = `<span class="ht-pill">EPF GROWTH</span><span class="ht-pill b">10 y ${fmt(fr.bals[10])}</span><span class="ht-pill g">r 2.5 %</span>`;
      } else if (fr.kind === 'grat') {
        const mx = earn / 2 * 30, x0 = 100, sx = y => x0 + y * 27, sy = v => 370 - v / mx * 300;
        for (let y = 1; y <= 30; y++) { const v = H.gratuity(y, earn), h = 370 - sy(v); ctx.save(); ctx.fillStyle = VCS.rgba(y === years ? AMBER : y < 5 ? RED : BLUE, y === years ? 0.9 : 0.35); ctx.fillRect(sx(y) - 10, 370 - Math.max(h, 2), 20, Math.max(h, 2)); ctx.restore(); if (y % 5 === 0) plot.label(ctx, String(y), sx(y), 390, { size: 11, align: 'center', color: th.muted }); }
        plot.label(ctx, 'years of service', 500, 412, { size: 12, align: 'center', color: th.muted }); plot.label(ctx, '< 5 years: nil', sx(2.5), 350, { size: 11, align: 'center', color: RED });
        plot.label(ctx, years < 5 ? 'no gratuity' : fmt(fr.g), sx(years), sy(fr.g) - 12, { size: 15, weight: 800, align: 'center', color: AMBER });
        head.innerHTML = `<span class="ht-pill">GRATUITY</span><span class="ht-pill b">${years} years</span><span class="ht-pill g">${fmt(fr.g)}</span>`;
      } else if (fr.kind === 'sur') {
        [[1, '≤ 1 month'], [2, '1–3 months'], [5, '3–6 months'], [9, '6–12 months'], [14, '> 12 months']].forEach(([m, n], k) => { const p = H.surcharge(m), h = p / 0.3 * 260, x = 120 + k * 160; ctx.save(); ctx.fillStyle = VCS.rgba(RED, 0.25 + k * 0.12); ctx.fillRect(x, 340 - h, 100, h); ctx.restore(); plot.label(ctx, `${Math.round(p * 100)} %`, x + 50, 330 - h, { size: 15, weight: 800, align: 'center', color: RED }); plot.label(ctx, fmt(fr.g * p), x + 50, 310 - h, { size: 11, align: 'center', color: th.muted }); plot.label(ctx, n, x + 50, 362, { size: 12, align: 'center', color: th.text }); });
        head.innerHTML = '<span class="ht-pill">SURCHARGE</span><span class="ht-pill b">10–30 %</span><span class="ht-pill g">pay in 30 days</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'monthly earnings', 50000, 400000, 10000, earn, v => { earn = Math.round(v); kit.setFrames(build(), true); }, v => fmt(v));
    kit.slider(ctrl, 'years of service', 1, 30, 1, years, v => { years = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
