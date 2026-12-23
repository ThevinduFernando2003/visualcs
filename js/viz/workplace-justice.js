/* VisualCS simulation — workplace justice: the conflict-of-interest procedure, three inquiries checked against natural justice (with a preparation-days slider), four refusals, five consent cases and De George's whistleblowing criteria (all from VCS.workjust) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('workplace-justice', function (kit) {
    const W = VCS.workjust, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Fair decisions at work');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    let days = 0, nwb = 3;
    function build() {
      const q0 = Object.assign({}, W.INQUIRIES[0][1], { prepDays: days });
      return [
        { s: 1, ph: 'coi', t: 'Conflict of interest: identify → declare → recuse → independent decision → record', x: 'Having a relative or an interest is not the failure. The failure is hiding it and staying in the decision.' },
        { s: 2, ph: 'nj', t: `Same-day inquiry (${days} days to prepare): ${W.inquiry(q0).length} natural-justice violations`, x: 'Hear the other side: notice, time, advice, evidence, cross-examination. No one judges their own cause. Give reasons. Move the slider to give the accused time to prepare.' },
        { s: 3, ph: 'ref', t: 'Refusing a task: insubordination or justified?', x: 'Only refusing a lawful, reasonable task within the job description is insubordination. Illegal acts may always be refused. A conflict of interest must be disclosed first.' },
        { s: 4, ph: 'cons', t: 'Informed consent: only (2) and (5) are valid', x: 'Consent needs disclosure and voluntariness. Deception, duress or coercion spoil it.' },
        { s: 5, ph: 'wb', t: `Whistleblowing with criteria 1–${nwb} met: ${W.whistle([0, 1, 2, 3, 4].map(k => k < nwb))}`, x: 'De George: serious harm, reported to the supervisor and internal channels exhausted make it permissible. Documented evidence and a good chance of preventing harm make it obligatory.', end: true }
      ];
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), q0 = Object.assign({}, W.INQUIRIES[0][1], { prepDays: days });
      head.innerHTML = `<span class="ht-pill">prep days ${days}</span><span class="ht-pill b">violations ${W.inquiry(q0).length}</span><span class="ht-pill g">whistle: ${W.whistle([0, 1, 2, 3, 4].map(k => k < nwb))}</span>`;
      if (fr.ph === 'coi') {
        W.COI_STEPS.forEach((s, k) => { const x = 20 + k * 196, y = 120; ctx.save(); ctx.fillStyle = VCS.rgba([AMBER, BLUE, PURPLE, GREEN, GREY][k], 0.18); ctx.fillRect(x, y, 180, 150); ctx.restore(); plot.label(ctx, String(k + 1), x + 90, y + 34, { size: 24, weight: 800, align: 'center', color: [AMBER, BLUE, PURPLE, GREEN, GREY][k] }); const words = s.split(' '); let line = '', yy = y + 66; words.forEach(w0 => { if ((line + ' ' + w0).length > 24) { plot.label(ctx, line, x + 90, yy, { size: 11.5, align: 'center' }); yy += 16; line = w0; } else line = line ? line + ' ' + w0 : w0; }); plot.label(ctx, line, x + 90, yy, { size: 11.5, align: 'center' }); if (k < 4) plot.arrow(ctx, x + 182, y + 75, x + 194, y + 75, th.muted, { w: 2 }); });
        plot.label(ctx, 'Case: a geologist on the steering committee approves her husband’s mining application without declaring it → landslide → dismissal', 500, 330, { size: 12, align: 'center', color: th.muted });
        calc.textContent = 'IESL 6 · NSPE I.4 · ACM/IEEE SE 4.05–4.06'; return;
      }
      if (fr.ph === 'nj') {
        const rows = [q0, W.INQUIRIES[1][1], W.INQUIRIES[2][1]], names = ['Same-day, biased', 'No reasons', 'Fair'];
        names.forEach((n, j) => plot.label(ctx, n, 600 + j * 140, 26, { size: 13, weight: 800, align: 'center' }));
        W.NJ.forEach(([code, req, rule], k) => { const y = 38 + k * 46; plot.label(ctx, req.length > 58 ? req.slice(0, 56) + '…' : req, 20, y + 20, { size: 12, weight: 700 }); plot.label(ctx, rule, 20, y + 36, { size: 10.5, color: th.muted }); rows.forEach((q, j) => { const bad = W.inquiry(q).includes(code); ctx.save(); ctx.fillStyle = VCS.rgba(bad ? RED : GREEN, 0.2); ctx.fillRect(540 + j * 140, y + 4, 120, 34); ctx.restore(); plot.label(ctx, bad ? '✗' : '✓', 600 + j * 140, y + 28, { size: 18, weight: 800, align: 'center', color: bad ? RED : GREEN }); }); });
        calc.textContent = rows.map((q, j) => `${names[j]}: ${W.inquiry(q).length} violations`).join(' · '); return;
      }
      if (fr.ph === 'ref') {
        W.REFUSALS.forEach(([n, t], k) => { const [v, why] = W.refusal(t), y = 30 + k * 88, col = v === 'Insubordination' ? RED : v === 'Justified' ? GREEN : AMBER; ctx.save(); ctx.fillStyle = VCS.rgba(col, 0.12); ctx.fillRect(20, y, 960, 76); ctx.restore(); plot.label(ctx, n, 36, y + 28, { size: 13, weight: 800 }); plot.label(ctx, why, 36, y + 54, { size: 11.5, color: th.muted }); plot.label(ctx, v, 966, y + 28, { size: 14, weight: 800, align: 'right', color: col }); });
        calc.textContent = W.REFUSALS.map(([n, t], k) => `(${k + 1}) ${W.refusal(t)[0]}`).join(' · '); return;
      }
      if (fr.ph === 'cons') {
        W.CONSENTS.forEach(([n, c], k) => { const v = W.consent(c), ok = v.startsWith('valid'), y = 24 + k * 72; ctx.save(); ctx.fillStyle = VCS.rgba(ok ? GREEN : RED, 0.12); ctx.fillRect(20, y, 960, 62); ctx.restore(); plot.label(ctx, `(${k + 1}) ${n}`, 36, y + 26, { size: 12.5, weight: 700 }); plot.label(ctx, v, 36, y + 48, { size: 12, weight: 800, color: ok ? GREEN : RED }); });
        calc.textContent = 'valid ⇔ informed ∧ no deception ∧ no duress ∧ no coercion'; return;
      }
      W.WB.forEach((c0, k) => { const on = k < nwb, y = 30 + k * 62; ctx.save(); ctx.fillStyle = VCS.rgba(on ? (k < 3 ? BLUE : PURPLE) : GREY, on ? 0.25 : 0.06); ctx.fillRect(20, y, 660, 52); ctx.restore(); plot.label(ctx, `${on ? '☑' : '☐'} ${k + 1}. ${c0}`, 36, y + 32, { size: 13, weight: on ? 800 : 500 }); });
      plot.line(ctx, [[700, 30], [700, 206]], BLUE, 3); plot.label(ctx, 'permissible', 712, 124, { size: 13, weight: 800, color: BLUE }); plot.line(ctx, [[700, 216], [700, 330]], PURPLE, 3); plot.label(ctx, '+ obligatory', 712, 278, { size: 13, weight: 800, color: PURPLE });
      const v = W.whistle([0, 1, 2, 3, 4].map(k => k < nwb)); plot.label(ctx, v.toUpperCase(), 500, 370, { size: 18, weight: 800, align: 'center', color: v === 'obligatory' ? PURPLE : v === 'permissible' ? BLUE : RED });
      calc.textContent = `criteria met: ${nwb} of 5 → ${v}`;
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'days to prepare (inquiry 1)', 0, 28, 1, days, v => { days = v; kit.setFrames(build(), true); }, v => `${v} d`);
    kit.slider(ctrl, 'whistleblowing criteria met', 0, 5, 1, nwb, v => { nwb = v; kit.setFrames(build(), true); }, v => `${v}/5`);
    return { frames: build(), render };
  });
})();
