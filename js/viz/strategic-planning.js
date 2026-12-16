/* VisualCS simulation — strategic planning: SWOT grid, TOWS strategies, weighted decision matrix, weight sensitivity chart, volunteer pool over seasons and a balanced scorecard (all animated) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('strategic-planning', function (kit) {
    const P = VCS.splan, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Strategic planning for a sports federation: analysis, choice, people and measurement');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    const OC = [BLUE, PURPLE, GREEN, AMBER];
    let crit = 0, retain = 0.55, R, Sn, V, V2;
    function build() {
      R = P.score(); Sn = P.sensitivity(crit); V = P.volunteers(8, 400, 150, retain); V2 = P.volunteers(8, 400, 150, 0.75);
      return [
        { s: 0, ph: 'swot', t: 'SWOT: where the federation stands', x: 'Internal factors on top (strengths, weaknesses), external factors below (opportunities, threats).' },
        { s: 1, ph: 'tows', t: 'TOWS: turning the analysis into strategies', x: 'Each quadrant pairs an internal and an external factor: use strengths, fix weaknesses, seize opportunities, counter threats.' },
        { s: 2, ph: 'mcda', t: `Weighted decision matrix: “${R[0].n}” ranks first`, x: 'Each option’s bar is split into the weighted contribution of each criterion; longer bars are better.' },
        { s: 3, ph: 'sens', t: `Sensitivity to the weight on “${P.CRITERIA[crit][0]}”`, x: 'Move the chosen weight from 0 to 0.7 (others scale down in proportion) and watch each option’s total. Where the top line changes, the decision changes.' },
        { s: 4, ph: 'vol', t: `Volunteers: ${Math.round(retain * 100)}% retention → long-run pool ${Math.round(V.steady)}`, x: 'Each season keeps a fraction of last season’s volunteers and adds 150 recruits. The pool tends to recruits ÷ (1 − retention). The red line is the 400 needed.' },
        { s: 5, ph: 'bsc', t: 'Balanced scorecard with SDG links', x: 'Four perspectives, each with measurable KPIs and the Sustainable Development Goals they support.', end: true }
      ];
    }
    function draw(i, fr, t) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill g">1st: ${R[0].n} (${R[0].total.toFixed(2)})</span><span class="ht-pill">2nd: ${R[1].n} (${R[1].total.toFixed(2)})</span><span class="ht-pill ${V.steady >= 400 ? 'g' : 'r'}">volunteer pool → ${Math.round(V.steady)} / 400</span>`;
      if (fr.ph === 'swot') {
        const Q = [['S', 'Strengths', GREEN, 20, 20], ['W', 'Weaknesses', RED, 510, 20], ['O', 'Opportunities', BLUE, 20, 210], ['T', 'Threats', AMBER, 510, 210]], n = Math.ceil(t * 4);
        Q.slice(0, n).forEach(([k, nm, col, x, y]) => { ctx.fillStyle = VCS.rgba(col, 0.1); ctx.fillRect(x, y, 470, 175); ctx.strokeStyle = col; ctx.strokeRect(x, y, 470, 175); plot.label(ctx, nm, x + 14, y + 26, { size: 15, weight: 800, color: col }); P.SWOT[k].forEach((s, j) => plot.label(ctx, '• ' + s, x + 20, y + 60 + j * 34, { size: 13 })); });
        plot.label(ctx, 'internal', 990, 105, { size: 10, align: 'right', color: th.muted }); plot.label(ctx, 'external', 990, 295, { size: 10, align: 'right', color: th.muted });
        calc.textContent = 'external factors come from a PESTLE scan: political, economic, social, technological, legal, environmental';
        return;
      }
      if (fr.ph === 'tows') {
        const Q = [['SO', 'Strengths × Opportunities', GREEN], ['WO', 'Weaknesses × Opportunities', BLUE], ['ST', 'Strengths × Threats', AMBER], ['WT', 'Weaknesses × Threats', RED]], n = Math.ceil(t * 4);
        Q.slice(0, n).forEach(([k, nm, col], j) => { const x = 20 + (j % 2) * 490, y = 20 + Math.floor(j / 2) * 190; ctx.fillStyle = VCS.rgba(col, 0.1); ctx.fillRect(x, y, 470, 175); ctx.strokeStyle = col; ctx.strokeRect(x, y, 470, 175); plot.label(ctx, `${k}: ${nm}`, x + 14, y + 26, { size: 14, weight: 800, color: col }); const words = P.TOWS[k].split(' '); let line = '', yy = y + 62; words.forEach(w => { if ((line + w).length > 52) { plot.label(ctx, line, x + 20, yy, { size: 13 }); yy += 22; line = ''; } line += w + ' '; }); plot.label(ctx, line, x + 20, yy, { size: 13 }); });
        calc.textContent = 'SO: offensive · WO: improve · ST: defend with strengths · WT: defensive';
        return;
      }
      if (fr.ph === 'mcda') {
        const sum = P.CRITERIA.reduce((a, c) => a + c[1], 0), mx = 10, X0 = 300, W = 600;
        P.CRITERIA.forEach(([nm, w], k) => { ctx.fillStyle = VCS.rgba([BLUE, PURPLE, GREEN, AMBER, RED][k], 0.6); ctx.fillRect(300 + k * 130, 18, 12, 12); plot.label(ctx, `${nm} (${w})`, 316 + k * 130, 29, { size: 9 }); });
        R.forEach((r, k) => { const y = 60 + k * 80; plot.label(ctx, r.n, X0 - 14, y + 26, { size: 13, weight: 800, align: 'right' }); let x = X0; r.v.forEach((s, c) => { const wv = s * P.CRITERIA[c][1] / sum, w2 = wv / mx * W * Math.min(1, t * 1.3); ctx.fillStyle = VCS.rgba([BLUE, PURPLE, GREEN, AMBER, RED][c], 0.6); ctx.fillRect(x, y, w2, 40); x += w2; }); plot.label(ctx, r.total.toFixed(2), x + 8, y + 26, { size: 14, weight: 800, mono: true, color: k ? th.text : GREEN }); });
        calc.textContent = 'scores are 1–10 with “higher = better” for every criterion (cost and risk are reversed so that cheaper and safer score higher)';
        return;
      }
      if (fr.ph === 'sens') {
        const X0 = 80, W = 740, Y0 = 340, H = 280, X = w => X0 + w / 0.7 * W, Y = s => Y0 - (s - 3) / 6 * H, n = Math.max(1, Math.ceil(t * Sn.rows.length));
        plot.line(ctx, [[X0, Y0], [X0 + W, Y0]], th.axis, 1); [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7].forEach(w => plot.label(ctx, w.toFixed(1), X(w), Y0 + 16, { size: 10, align: 'center', color: th.muted })); [3, 5, 7, 9].forEach(s => plot.label(ctx, String(s), X0 - 8, Y(s) + 4, { size: 10, align: 'right', color: th.muted }));
        P.OPTIONS.forEach(([nm], k) => { plot.line(ctx, Sn.rows.slice(0, n).map(r => [X(r.wi), Y(r.sc[k])]), OC[k], 2.6); const last = Sn.rows[Math.min(n, Sn.rows.length) - 1]; plot.label(ctx, nm.split(' ').slice(0, 2).join(' '), X(last.wi) + 6, Y(last.sc[k]) + 4 + (k - 1.5) * 9, { size: 11, weight: 800, color: OC[k] }); });
        const cw = P.CRITERIA[crit][1]; plot.line(ctx, [[X(cw), 40], [X(cw), Y0]], GREY, 1.4, [5, 4]); plot.label(ctx, `current ${cw}`, X(cw) + 4, 50, { size: 11, color: th.muted });
        Sn.switches.forEach(s => { plot.line(ctx, [[X(s.at), 40], [X(s.at), Y0]], RED, 2, [3, 3]); plot.label(ctx, `leader changes at ${s.at.toFixed(2)}`, X(s.at) + 4, 70, { size: 11, weight: 800, color: RED }); });
        plot.label(ctx, `weight on ${P.CRITERIA[crit][0]}`, X0 + W, Y0 + 34, { size: 11, align: 'right', color: th.muted });
        calc.textContent = Sn.switches.length ? Sn.switches.map(s => `at ${s.at.toFixed(2)}: ${s.from} → ${s.to}`).join('; ') : 'the leader never changes for this weight — robust';
        return;
      }
      if (fr.ph === 'vol') {
        const X0 = 80, W = 820, Y0 = 340, H = 280, X = s => X0 + s / 8 * W, Y = a => Y0 - a / 700 * H, n = Math.ceil(t * 9);
        plot.line(ctx, [[X0, Y0], [X0 + W, Y0]], th.axis, 1); for (let s = 0; s <= 8; s++) plot.label(ctx, `season ${s}`, X(s), Y0 + 16, { size: 10, align: 'center', color: th.muted }); [0, 200, 400, 600].forEach(a => plot.label(ctx, String(a), X0 - 8, Y(a) + 4, { size: 10, align: 'right', color: th.muted }));
        plot.line(ctx, [[X0, Y(400)], [X0 + W, Y(400)]], RED, 2, [6, 4]); plot.label(ctx, 'needed: 400', X0 + W - 4, Y(400) - 8, { size: 11, weight: 800, align: 'right', color: RED });
        [[V, BLUE, `retention ${Math.round(retain * 100)}%`], [V2, GREEN, 'retention 75% (training + recognition)']].forEach(([vv, col, nm]) => { plot.line(ctx, vv.out.slice(0, n).map(o => [X(o.s), Y(o.active)]), col, 3); vv.out.slice(0, n).forEach(o => { ctx.save(); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(X(o.s), Y(o.active), 4, 0, 7); ctx.fill(); ctx.restore(); }); plot.line(ctx, [[X0, Y(vv.steady)], [X0 + W, Y(vv.steady)]], VCS.rgba(col, 0.5), 1, [2, 4]); plot.label(ctx, `${nm} → ${Math.round(vv.steady)}`, X0 + 10, Y(vv.steady) - 6, { size: 11, weight: 800, color: col }); });
        calc.textContent = `pool = 150 ÷ (1 − ${retain}) = ${Math.round(V.steady)}; each season ${Math.round((1 - retain) * 100)}% of volunteers leave`;
        return;
      }
      P.BSC.slice(0, Math.ceil(t * 4)).forEach(([nm, kpis, sdg], k) => { const x = 20 + (k % 2) * 490, y = 20 + Math.floor(k / 2) * 190, col = [BLUE, GREEN, AMBER, PURPLE][k]; ctx.fillStyle = VCS.rgba(col, 0.1); ctx.fillRect(x, y, 470, 175); ctx.strokeStyle = col; ctx.strokeRect(x, y, 470, 175); plot.label(ctx, nm, x + 14, y + 28, { size: 15, weight: 800, color: col }); kpis.forEach((kp, j) => plot.label(ctx, '◆ ' + kp, x + 20, y + 66 + j * 30, { size: 13 })); plot.label(ctx, sdg, x + 20, y + 150, { size: 12, weight: 800, color: th.muted }); });
      calc.textContent = 'each KPI has a target and a review date; the scorecard is reported to the board and funders every year';
    }
    function render(i, fr, o) { plot.animate(C, o && o.animate, 1400, tt => draw(i, fr, tt)); }
    P.CRITERIA.forEach(([nm], k) => { const b = kit.h('button', { class: 'btn btn-sm', type: 'button' }, nm.split(' (')[0]); b.addEventListener('click', () => { crit = k; kit.setFrames(build(), true); }); ctrl.appendChild(b); });
    kit.slider(ctrl, 'volunteer retention', 0.3, 0.9, 0.05, retain, v => { retain = +v.toFixed(2); kit.setFrames(build(), true); }, v => Math.round(v * 100) + '%');
    return { frames: build(), render };
  });
})();
