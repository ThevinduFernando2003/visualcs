/* VisualCS simulation — the engineering profession: skills vs competence, the IEA roles and accords, seven profiles registered with the IESL and ECSL, the 17-member ECSL council, and a career ladder gated by chartership with a years-of-experience slider (all from VCS.profession) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('engineering-profession', function (kit) {
    const P = VCS.profession, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'From degree to chartership and registration');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8', SLATE = '#475569';
    let yrs = 12;
    function build() {
      const f = [{ s: 1, ph: 'skill', t: 'Skills vs competence', x: 'A skill is expertise in one task. A competence combines knowledge, skills, experience, attitude and the ability to apply them in a role. Competences grow with your career.' },
        { s: 2, ph: 'iea', t: 'IEA roles: engineer, technologist, technician', x: 'The Washington, Sydney and Dublin Accords recognise four-, three- and two-year qualifications. They map to complex, broadly defined and well-defined engineering problems.' }];
      P.PROFILES.forEach(([n, p], k) => { const r = P.register(p); f.push({ s: 3, ph: 'reg', k, t: `${n} → IESL: ${r.iesl || '—'} · ECSL: ${r.ecsl || '—'}`, x: r.ceng ? 'All the conditions for chartership are met: AMIE, at least five years under a Chartered Engineer, reports, the B paper and the interview with the A paper.' : k === 2 ? 'Without the Management (B) paper the chartership conditions are not met, so this engineer stays an Associate Member.' : 'Registration follows the qualification route: IESL grades for degree holders, IIESL for incorporated engineers and diplomates, direct registration for NVQ4 technicians.' }); });
      f.push({ s: 4, ph: 'council', t: `ECSL council: ${P.councilBy('ex officio')} ex officio + ${P.councilBy('nominated')} nominated = ${P.councilTotal()}`, x: 'The Engineering Council Sri Lanka (Act No. 4 of 2017) is a regulatory body. Its council combines university deans, TVEC, the IESL and the IIESL so that every practitioner category is represented.' });
      f.push({ s: 5, ph: 'career', t: `After ${yrs} years: ${P.career(yrs, true)[0]} if chartered, ${P.career(yrs, false)[0]} if not`, x: 'In a typical Type-1 hierarchy, chartership is required from Deputy General Manager (about ten years) upwards. Move the slider to compare the two paths.', end: true });
      return f;
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill">ECSL council ${P.councilTotal()}</span><span class="ht-pill b">${yrs} years</span><span class="ht-pill g">CEng: ${P.career(yrs, true)[0]}</span>`;
      if (fr.ph === 'skill') {
        plot.table(ctx, 40, 30, [['', 'Skill', 'Competence'], ...P.SKILL_VS_COMP], { colW: [160, 330, 410], rowH: 44, head: true, size: 13, fill: (r, k) => (r > 0 && k === 1 ? VCS.rgba(BLUE, 0.08) : r > 0 && k === 2 ? VCS.rgba(GREEN, 0.08) : null) });
        calc.textContent = 'competence = knowledge + skills + experience + attitude + ability to apply'; return;
      }
      if (fr.ph === 'iea') {
        const cols = [PURPLE, BLUE, GREEN];
        P.IEA.forEach(([role, acc, yr, prob, ag], k) => { const h = 90 + yr * 50, x = 90 + k * 290, y = 360 - h; ctx.save(); ctx.fillStyle = VCS.rgba(cols[k], 0.2); ctx.strokeStyle = cols[k]; ctx.fillRect(x, y, 240, h); ctx.strokeRect(x, y, 240, h); ctx.restore(); plot.label(ctx, role, x + 120, y + 28, { size: 15, weight: 800, align: 'center', color: cols[k] }); plot.label(ctx, `${acc} · ${yr}-year`, x + 120, y + 54, { size: 12.5, weight: 700, align: 'center' }); plot.label(ctx, prob, x + 120, y + 80, { size: 11.5, align: 'center', color: th.muted }); plot.label(ctx, ag, x + 120, y + 104, { size: 11.5, align: 'center', color: th.muted }); });
        calc.textContent = 'IEA: 41 jurisdictions · 29 countries · 7 agreements'; return;
      }
      if (fr.ph === 'reg') {
        ['Profile', 'IEA', 'IESL', 'ECSL'].forEach((hh, k) => plot.label(ctx, hh, [20, 380, 520, 790][k], 24, { size: 13, weight: 800, color: th.muted }));
        P.PROFILES.slice(0, fr.k + 1).forEach(([n, p], q) => { const r = P.register(p), y = 36 + q * 48, on = q === fr.k; ctx.save(); ctx.fillStyle = VCS.rgba(r.ceng ? PURPLE : BLUE, on ? 0.2 : 0.07); ctx.fillRect(14, y, 972, 42); ctx.restore(); plot.label(ctx, n.length > 50 ? n.slice(0, 48) + '…' : n, 20, y + 26, { size: 11.5, weight: on ? 800 : 500 }); plot.label(ctx, r.iea ? r.iea[1] : '—', 380, y + 26, { size: 11.5 }); plot.label(ctx, (r.iesl || '—').replace('Corporate member — ', ''), 520, y + 26, { size: 11.5, weight: r.ceng ? 800 : 500, color: r.ceng ? PURPLE : th.text }); plot.label(ctx, r.ecsl || '—', 790, y + 26, { size: 11.5 }); });
        const r = P.register(P.PROFILES[fr.k][1]); calc.textContent = `${P.PROFILES[fr.k][0]}: ${r.iea ? r.iea[0] + ' (' + r.iea[1] + ')' : 'no accord route'} · ${r.iesl || 'not an IESL member'} · ${r.ecsl || 'not registrable'}`; return;
      }
      if (fr.ph === 'council') {
        const cx = 260, cy = 200, R = 150, tot = P.councilTotal(), cols = [BLUE, '#0891b2', PURPLE, AMBER, GREEN, SLATE]; let a0 = -Math.PI / 2;
        P.COUNCIL.forEach(([n, c0], k) => { const a1 = a0 + c0 / tot * 2 * Math.PI; ctx.save(); ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, R, a0, a1); ctx.closePath(); ctx.fillStyle = cols[k]; ctx.globalAlpha = 0.8; ctx.fill(); ctx.restore(); const am = (a0 + a1) / 2; plot.label(ctx, String(c0), cx + R * 0.65 * Math.cos(am), cy + R * 0.65 * Math.sin(am) + 5, { size: 15, weight: 800, align: 'center', color: '#fff' }); a0 = a1; });
        P.COUNCIL.forEach(([n, c0, kd], k) => { const y = 60 + k * 50; ctx.save(); ctx.fillStyle = cols[k]; ctx.fillRect(470, y, 18, 18); ctx.restore(); plot.label(ctx, `${n} — ${c0}`, 498, y + 14, { size: 12.5, weight: 700 }); plot.label(ctx, kd, 498, y + 32, { size: 11, color: th.muted }); });
        calc.textContent = `${P.councilBy('ex officio')} ex officio (3 deans + DG TVEC) + ${P.councilBy('nominated')} nominated (7 IESL + 4 IIESL + 1 SLES + 1 TVEC) = ${P.councilTotal()}`; return;
      }
      const X0 = 70, Ys = k => 350 - k * 54;
      P.CAREER.forEach(([n, y, need], k) => { const yy = Ys(k); ctx.save(); ctx.fillStyle = VCS.rgba(need ? PURPLE : BLUE, 0.12); ctx.fillRect(X0, yy - 22, 300, 40); ctx.restore(); plot.label(ctx, `${n} (${y} y)${need ? ' — CEng' : ''}`, X0 + 12, yy + 4, { size: 12.5, weight: 700 }); });
      [[true, PURPLE, 520, 'Chartered'], [false, AMBER, 760, 'Not chartered']].forEach(([ce, col, x, lab]) => { const c = P.career(yrs, ce), k = P.CAREER.indexOf(c); plot.label(ctx, lab, x, 30, { size: 14, weight: 800, align: 'center', color: col }); for (let j = 0; j <= k; j++) { ctx.save(); ctx.fillStyle = VCS.rgba(col, j === k ? 0.85 : 0.3); ctx.fillRect(x - 90, Ys(j) - 22, 180, 40); ctx.restore(); } plot.label(ctx, c[0], x, Ys(k) + 4, { size: 12, weight: 800, align: 'center', color: '#fff' }); });
      calc.textContent = `${yrs} years → chartered: ${P.career(yrs, true)[0]} · not chartered: ${P.career(yrs, false)[0]}`;
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'years of experience', 0, 30, 1, yrs, v => { yrs = v; kit.setFrames(build(), true); }, v => `${v} y`);
    return { frames: build(), render };
  });
})();
