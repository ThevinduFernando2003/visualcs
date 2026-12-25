/* VisualCS simulation — workplace health and safety: hazard types, the three approaches, five hazards on a likelihood × severity matrix, the hierarchy of controls on the top risk, lost-time injury frequency and severity rates (sliders: injuries, employees), and audits vs inspections, from VCS.hrm */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('workplace-health-safety', function (kit) {
    const H = VCS.hrm, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Workplace health and safety');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed';
    const BAND = { high: RED, medium: AMBER, low: GREEN };
    let inj = 6, emp = 250;
    const box = (ctx, x, y, w, h, c, t, s, th, a = 0.12) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, a); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h); ctx.restore(); plot.label(ctx, t, x + w / 2, y + (s ? h / 2 - 2 : h / 2 + 5), { size: 13, weight: 800, align: 'center', color: th.text }); if (s) plot.label(ctx, s, x + w / 2, y + h / 2 + 16, { size: 11, align: 'center', color: th.muted }); };
    function build() {
      const f = [], rs = H.HAZARDS.map(h => ({ n: h[0], l: h[1], s: h[2], r: H.risk(h[1], h[2]) }));
      f.push({ s: 0, kind: 'types', t: 'Hazards: physical, chemical, biological, ergonomic and psychosocial; health, safety and well-being cover all of them', x: 'Protect employees, contractors, customers and the public.' });
      f.push({ s: 1, kind: 'approach', t: 'Three approaches: organisational (policy, culture), individual (training, motivation), engineering (safe design, ergonomics)', x: 'A shared responsibility of managers and every individual.' });
      rs.forEach((h, k) => f.push({ s: 2, kind: 'matrix', rs, upto: k, t: `${h.n}: likelihood ${h.l} × severity ${h.s} = ${h.r.score} (${h.r.band})`, x: 'Bands: low < 8, medium 8–14, high ≥ 15.' }));
      H.CONTROLS.forEach((c, k) => f.push({ s: 3, kind: 'hier', upto: k, t: `Hierarchy of controls, level ${k + 1}: ${c} — ${['automate loading, keep pedestrians out', 'smaller, slower vehicles', 'barriers separating routes', 'banksman rule, training, rotas', 'high-visibility vests, safety shoes'][k]}`, x: k === 4 ? 'PPE is the last line: it relies on people every time.' : 'Work down from the most effective.' }));
      const hr = H.hours(emp, 45, 48), ir = H.injuryRates(inj, inj * 15, hr);
      f.push({ s: 4, kind: 'rates', hr, ir, t: `${emp} × 45 h × 48 wk = ${hr.toLocaleString('en')} h; LTIFR = ${inj} × 10⁶ / ${hr.toLocaleString('en')} = ${ir.ltifr}; severity = ${inj * 15} days × 10⁶ / h = ${ir.severity}`, x: 'Rates per million hours let sites of different sizes be compared.' });
      f.push({ s: 5, kind: 'audit', t: 'Audit: a full review of the safety system; inspection: a frequent check of a specific area or equipment', x: 'Add occupational health, stress management and welfare programmes.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'types') {
        [['Physical', 'machinery, noise, falls', BLUE], ['Chemical', 'fumes, solvents', AMBER], ['Biological', 'infectious disease', GREEN], ['Ergonomic', 'posture, lifting', PURPLE], ['Psychosocial', 'stress, bullying, violence', RED]].forEach(([n, s, c], k) => box(ctx, 30 + k * 192, 90, 170, 110, c, n, s, th));
        [['Health', 'physical, mental, emotional fitness'], ['Safety', 'hazard-free environment'], ['Well-being', 'welfare, quality of life']].forEach(([n, s], k) => box(ctx, 80 + k * 290, 270, 260, 90, GREEN, n, s, th, 0.08));
        head.innerHTML = '<span class="ht-pill">HAZARDS</span><span class="ht-pill b">5 types</span><span class="ht-pill g">health · safety · well-being</span>';
      } else if (fr.kind === 'approach') {
        [['Organisational', 'policy, safety-first culture, committees, records, penalties', BLUE], ['Individual', 'training, communication, rewarding safe behaviour', PURPLE], ['Engineering', 'safe workplaces, equipment, clothing, ergonomics', AMBER]].forEach(([n, s, c], k) => box(ctx, 40 + k * 320, 120, 280, 150, c, n, s, th));
        plot.label(ctx, 'shared responsibility: managers lead, everyone follows procedures and looks out for others', 500, 340, { size: 13, align: 'center', color: th.muted });
        head.innerHTML = '<span class="ht-pill">APPROACHES</span><span class="ht-pill b">3</span><span class="ht-pill g">combined</span>';
      } else if (fr.kind === 'matrix') {
        const x0 = 120, y0 = 380, cw = 72, ch = 68;
        for (let l = 1; l <= 5; l++) for (let s = 1; s <= 5; s++) { const b = H.risk(l, s).band; ctx.save(); ctx.fillStyle = VCS.rgba(BAND[b], 0.18); ctx.fillRect(x0 + (s - 1) * cw, y0 - l * ch, cw - 2, ch - 2); ctx.restore(); plot.label(ctx, String(l * s), x0 + (s - 1) * cw + 10, y0 - l * ch + 16, { size: 10, color: th.muted }); }
        for (let k = 1; k <= 5; k++) { plot.label(ctx, String(k), x0 + (k - 0.5) * cw, y0 + 20, { size: 12, align: 'center', color: th.text }); plot.label(ctx, String(k), x0 - 14, y0 - (k - 0.5) * ch + 4, { size: 12, align: 'center', color: th.text }); }
        plot.label(ctx, 'severity →', x0 + 2.5 * cw, y0 + 42, { size: 12, align: 'center', color: th.muted }); plot.label(ctx, 'likelihood ↑', x0 - 30, 30, { size: 12, color: th.muted });
        fr.rs.forEach((h, k) => { if (k > fr.upto) return; const cx = x0 + (h.s - 0.5) * cw + (k === 4 ? 14 : 0), cy = y0 - (h.l - 0.5) * ch; plot.circle(ctx, cx, cy, 13, BAND[h.r.band], { fill: BAND[h.r.band] }); plot.label(ctx, String(k + 1), cx, cy + 5, { size: 12, weight: 800, align: 'center', color: '#fff' }); });
        fr.rs.forEach((h, k) => plot.label(ctx, `${k + 1}. ${h.n}  ${h.l} × ${h.s} = ${h.r.score}  ${h.r.band}`, 540, 80 + k * 50, { size: 14, weight: k === fr.upto ? 800 : 400, color: k <= fr.upto ? BAND[h.r.band] : th.muted }));
        head.innerHTML = `<span class="ht-pill">RISK MATRIX</span><span class="ht-pill b">${fr.rs[fr.upto].n}</span><span class="ht-pill g">${fr.rs[fr.upto].r.score}</span>`;
      } else if (fr.kind === 'hier') {
        H.CONTROLS.forEach((c, k) => { const w = 820 - k * 130, y = 30 + k * 76, col = [GREEN, GREEN, BLUE, AMBER, RED][k]; ctx.save(); ctx.fillStyle = VCS.rgba(col, k <= fr.upto ? 0.45 : 0.08); ctx.fillRect(500 - w / 2, y, w, 64); ctx.restore(); plot.label(ctx, c, 500, y + 38, { size: 14, weight: k === fr.upto ? 800 : 500, align: 'center', color: th.text }); });
        plot.label(ctx, 'most effective', 40, 60, { size: 12, color: GREEN }); plot.label(ctx, 'least effective', 40, 370, { size: 12, color: RED });
        head.innerHTML = `<span class="ht-pill">HIERARCHY</span><span class="ht-pill b">${H.CONTROLS[fr.upto]}</span><span class="ht-pill g">forklift risk</span>`;
      } else if (fr.kind === 'rates') {
        const mx = Math.max(40, fr.ir.ltifr * 1.2);
        [['LTIFR', fr.ir.ltifr, BLUE, 'injuries per million hours'], ['target (half)', +(fr.ir.ltifr / 2).toFixed(2), GREEN, 'next year']].forEach(([n, v, c, s], k) => { const x = 200 + k * 260, h = v / mx * 280; ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.6); ctx.fillRect(x, 360 - h, 140, h); ctx.restore(); plot.label(ctx, String(v), x + 70, 350 - h, { size: 16, weight: 800, align: 'center', color: c }); plot.label(ctx, n, x + 70, 382, { size: 13, weight: 800, align: 'center', color: th.text }); plot.label(ctx, s, x + 70, 402, { size: 11, align: 'center', color: th.muted }); });
        plot.label(ctx, `severity rate ${fr.ir.severity}`, 760, 160, { size: 16, weight: 800, color: RED }); plot.label(ctx, `${fr.ir.avgDays} days per injury`, 760, 190, { size: 13, color: th.muted }); plot.label(ctx, `${fr.hr.toLocaleString('en')} hours worked`, 760, 220, { size: 13, color: th.muted });
        head.innerHTML = `<span class="ht-pill">RATES</span><span class="ht-pill b">LTIFR ${fr.ir.ltifr}</span><span class="ht-pill g">severity ${fr.ir.severity}</span>`;
      } else if (fr.kind === 'audit') {
        box(ctx, 60, 60, 400, 190, BLUE, 'Safety audit', 'whole system · periodic · advisers or external agencies', th);
        box(ctx, 540, 60, 400, 190, AMBER, 'Safety inspection', 'specific area or equipment · frequent · supervisors', th);
        [['Occupational health', 'screening, counselling'], ['Stress management', 'workload, support'], ['Welfare services', 'canteen, transport, facilities']].forEach(([n, s], k) => box(ctx, 60 + k * 300, 290, 280, 90, GREEN, n, s, th, 0.08));
        head.innerHTML = '<span class="ht-pill">SUSTAIN</span><span class="ht-pill b">audit</span><span class="ht-pill g">inspection</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'lost-time injuries', 1, 20, 1, inj, v => { inj = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    kit.slider(ctrl, 'employees', 50, 1000, 50, emp, v => { emp = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
