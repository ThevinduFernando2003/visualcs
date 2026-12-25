/* VisualCS simulation — industrial relations: the four dimensions and the parties, the psychological contract, dispute causes, the settlement ladder, the tribunal appeal path with the 21-day strike-notice clock, man-days lost (sliders: workers, days), and trade union roles, from VCS.hrm */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('industrial-relations-disputes', function (kit) {
    const H = VCS.hrm, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Industrial relations and disputes');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed';
    const LAD = [GREEN, BLUE, AMBER, RED];
    let workers = 400, days = 5;
    const box = (ctx, x, y, w, h, c, t, s, th, a = 0.12) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, a); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h); ctx.restore(); plot.label(ctx, t, x + w / 2, y + (s ? h / 2 - 2 : h / 2 + 5), { size: 13, weight: 800, align: 'center', color: th.text }); if (s) plot.label(ctx, s, x + w / 2, y + h / 2 + 16, { size: 11, align: 'center', color: th.muted }); };
    function build() {
      const f = [];
      f.push({ s: 0, kind: 'dims', t: 'Four dimensions of the employment relationship: parties, substance, structure, operation', x: 'Internal parties: managers, employees, unions, works councils; external: employer bodies, regulators, the state.' });
      f.push({ s: 1, kind: 'psych', t: 'Psychological contract: unwritten mutual expectations; trust is the social capital it rests on', x: 'Breaking it hurts commitment even when the written contract is kept.' });
      f.push({ s: 2, kind: 'causes', t: 'Dispute causes: economic, managerial, political and other', x: 'Impact: operations, employers, employees, the public, the economy.' });
      H.SETTLE.forEach((st, k) => f.push({ s: 3, kind: 'ladder', upto: k, t: `${st[0]} (${st[2]}): ${st[1]}`, x: k === 3 ? 'The ultimate legal remedy under the Industrial Disputes Act.' : 'If it fails, climb one rung.' }));
      f.push({ s: 4, kind: 'appeal', t: 'Labour tribunal → provincial High Court → Court of Appeal (within one year) → Supreme Court; strike notice on day 3 → earliest strike day ' + H.strikeDate(3), x: 'Retrenchment needs one month’s written notice to the worker and the union.' });
      f.push({ s: 4, kind: 'mandays', md: H.manDays(workers, days), t: `Man-days lost = ${workers} workers × ${days} days = ${H.manDays(workers, days).toLocaleString('en')}`, x: 'A common measure of the cost of a dispute.' });
      f.push({ s: 5, kind: 'union', t: 'Trade union roles: political, market, regulatory, service, enhancement, welfare; register within three months', x: 'Unfair labour practices (anti-union dismissal, forcing membership) are banned.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'dims') {
        [['Parties', 'who is involved', BLUE], ['Substance', 'job, rewards, career, culture', PURPLE], ['Structure', 'formal rules, informal understandings', AMBER], ['Operation', 'pattern, process, style', GREEN]].forEach(([n, s, c], k) => box(ctx, 30 + k * 240, 40, 220, 100, c, n, s, th));
        H.PARTIES.forEach(([n, s], k) => box(ctx, 60 + k * 450, 200, 430, 150, k ? AMBER : BLUE, n + ' parties', s, th, 0.08));
        head.innerHTML = '<span class="ht-pill">DIMENSIONS</span><span class="ht-pill b">4</span><span class="ht-pill g">parties</span>';
      } else if (fr.kind === 'psych') {
        box(ctx, 60, 120, 260, 140, BLUE, 'Employer offers', 'security, fair treatment, development', th);
        box(ctx, 680, 120, 260, 140, PURPLE, 'Employee offers', 'effort, loyalty, flexibility', th);
        plot.arrow(ctx, 330, 170, 670, 170, GREEN, { w: 3, label: 'expectations' }); plot.arrow(ctx, 670, 220, 330, 220, GREEN, { w: 3 });
        plot.label(ctx, 'TRUST', 500, 300, { size: 20, weight: 800, align: 'center', color: GREEN }); plot.label(ctx, 'unwritten · breach → lower commitment, disputes', 500, 330, { size: 12, align: 'center', color: th.muted });
        head.innerHTML = '<span class="ht-pill">PSYCHOLOGICAL CONTRACT</span><span class="ht-pill b">unwritten</span><span class="ht-pill g">trust</span>';
      } else if (fr.kind === 'causes') {
        [['Economic', 'pay, cost of living, bonus, long hours', BLUE], ['Managerial', 'union non-recognition, broken agreements, unfair termination', PURPLE], ['Political', 'political influence, rival unions, government', AMBER], ['Other', 'safety, change, benefits, leave', GREEN]].forEach(([n, s, c], k) => box(ctx, 40 + (k % 2) * 470, 40 + Math.floor(k / 2) * 170, 450, 140, c, n, s, th));
        head.innerHTML = '<span class="ht-pill">CAUSES</span><span class="ht-pill b">4 types</span><span class="ht-pill g">diagnose</span>';
      } else if (fr.kind === 'ladder') {
        H.SETTLE.forEach(([n, s, f2], k) => { const x = 40 + k * 235, y = 300 - k * 80; ctx.save(); ctx.fillStyle = VCS.rgba(LAD[k], k <= fr.upto ? 0.4 : 0.06); ctx.strokeStyle = LAD[k]; ctx.lineWidth = 2; ctx.fillRect(x, y, 210, 90); ctx.strokeRect(x, y, 210, 90); ctx.restore(); plot.label(ctx, n, x + 105, y + 36, { size: 13, weight: 800, align: 'center', color: th.text }); plot.label(ctx, s, x + 105, y + 56, { size: 11, align: 'center', color: th.muted }); plot.label(ctx, f2, x + 105, y + 76, { size: 11, weight: 700, align: 'center', color: LAD[k] }); });
        plot.arrow(ctx, 60, 410, 940, 410, th.muted, { w: 2, label: 'more formal, less control by the parties' });
        head.innerHTML = `<span class="ht-pill">SETTLEMENT</span><span class="ht-pill b">${H.SETTLE[fr.upto][0]}</span><span class="ht-pill g">${H.SETTLE[fr.upto][2]}</span>`;
      } else if (fr.kind === 'appeal') {
        ['Labour tribunal', 'High Court (province)', 'Court of Appeal', 'Supreme Court'].forEach((n, k) => { box(ctx, 30 + k * 245, 40, 210, 70, LAD[k], n, k === 2 ? 'decide within 1 year' : '', th); if (k) plot.arrow(ctx, 30 + k * 245 - 33, 75, 30 + k * 245 - 2, 75, th.muted, { w: 2 }); });
        const x0 = 80, x1 = 920, sx = d => x0 + d / 30 * (x1 - x0);
        plot.line(ctx, [[x0, 280], [x1, 280]], th.axis, 2);
        for (let d = 0; d <= 30; d += 3) plot.label(ctx, String(d), sx(d), 302, { size: 11, align: 'center', color: th.muted });
        ctx.save(); ctx.fillStyle = VCS.rgba(AMBER, 0.25); ctx.fillRect(sx(3), 250, sx(24) - sx(3), 30); ctx.restore();
        plot.circle(ctx, sx(3), 280, 9, BLUE, { fill: BLUE }); plot.label(ctx, 'notice day 3', sx(3), 236, { size: 12, align: 'center', color: BLUE });
        plot.circle(ctx, sx(24), 280, 9, RED, { fill: RED }); plot.label(ctx, `earliest strike day ${H.strikeDate(3)}`, sx(24), 236, { size: 12, weight: 800, align: 'center', color: RED });
        plot.label(ctx, '21 days for conciliation (essential industry)', sx(13.5), 340, { size: 13, align: 'center', color: AMBER });
        head.innerHTML = '<span class="ht-pill">LEGAL PATH</span><span class="ht-pill b">appeals</span><span class="ht-pill g">21-day notice</span>';
      } else if (fr.kind === 'mandays') {
        const cols = 40, n = Math.min(workers, 1000), cell = Math.max(4, Math.min(14, Math.floor(820 / cols)));
        for (let k = 0; k < n; k += 10) { const j = k / 10, x = 80 + (j % cols) * (cell + 6), y = 60 + Math.floor(j / cols) * (cell + 6); ctx.save(); ctx.fillStyle = VCS.rgba(RED, 0.55); ctx.fillRect(x, y, cell, cell); ctx.restore(); }
        plot.label(ctx, 'each square = 10 workers', 80, 40, { size: 12, color: th.muted });
        plot.label(ctx, `${workers} × ${days} days = ${fr.md.toLocaleString('en')} man-days lost`, 500, 370, { size: 22, weight: 800, align: 'center', color: RED });
        head.innerHTML = `<span class="ht-pill">COST</span><span class="ht-pill b">${workers} workers</span><span class="ht-pill g">${fr.md.toLocaleString('en')} man-days</span>`;
      } else if (fr.kind === 'union') {
        [['Political', 'influence decisions'], ['Market', 'wage bargaining'], ['Regulatory', 'job standards'], ['Service', 'member services'], ['Enhancement', 'develop people'], ['Welfare', 'assistance']].forEach(([n, s], k) => box(ctx, 40 + (k % 3) * 310, 40 + Math.floor(k / 3) * 120, 290, 100, [BLUE, PURPLE, AMBER, GREEN, BLUE, PURPLE][k], n, s, th));
        plot.label(ctx, 'Trade Unions Ordinance 1935: register within 3 months · members aged 16–21 allowed · unfair labour practices banned', 500, 330, { size: 12, align: 'center', color: th.muted });
        head.innerHTML = '<span class="ht-pill">TRADE UNIONS</span><span class="ht-pill b">6 roles</span><span class="ht-pill g">collective voice</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'workers on strike', 50, 1000, 50, workers, v => { workers = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    kit.slider(ctrl, 'days lost', 1, 20, 1, days, v => { days = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
