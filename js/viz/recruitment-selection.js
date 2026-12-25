/* VisualCS simulation — recruitment and selection: the yield pyramid built back from hires (sliders: hires, offer acceptance), internal vs external sources, an AIDA advert, candidates crossing selection hurdles, methods on cost/speed/quality, and weighted scoring of three finalists, from VCS.hrm */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('recruitment-selection', function (kit) {
    const H = VCS.hrm, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Recruitment and selection');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    const SC = [BLUE, PURPLE, AMBER, RED, GREEN];
    let hires = 8, acc = 0.8;
    const box = (ctx, x, y, w, h, c, t, s, th, a = 0.12) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, a); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h); ctx.restore(); plot.label(ctx, t, x + w / 2, y + (s ? h / 2 - 2 : h / 2 + 5), { size: 13, weight: 800, align: 'center', color: th.text }); if (s) plot.label(ctx, s, x + w / 2, y + h / 2 + 16, { size: 11, align: 'center', color: th.muted }); };
    function build() {
      const rates = [0.25, 0.5, 0.4, acc], p = H.pyramid(hires, rates), f = [];
      const pf = k =>  ({ s: k === 4 ? 0 : 2, kind: 'pyr', p, upto: k, rates, t: k === 4 ? `Start from the need: ${hires} hires` : `${H.STAGES[k]} = ⌈${p[k + 1]} / ${rates[k]}⌉ = ${p[k]}`, x: k === 0 ? `Selection ratio ${hires}/${p[0]} = ${H.selectionRatio(hires, p[0])}` : 'Work back up the pyramid through each pass rate.' });
      f.push(pf(4));
      f.push({ s: 1, kind: 'sources', t: 'Sources: internal (posting, referrals, skills inventory, former staff) vs external (adverts, agencies, job fairs, campus, e-recruitment)', x: 'Internal is cheap and motivating; external brings new skills and ideas.' });
      f.push({ s: 1, kind: 'aida', t: 'An AIDA advert: Attention (headline) → Interest (organisation, job) → Desire (pay, benefits, growth) → Action (how to apply)', x: 'It also states the person required, so unsuitable applicants self-select out.' });
      for (let k = 3; k >= 0; k--) f.push(pf(k));
      f.push({ s: 3, kind: 'hurdles', p, t: 'Selection is a series of hurdles: screening, tests, interviews, assessment, references, offer', x: 'Each hurdle removes candidates; the order puts cheap filters first.' });
      f.push({ s: 4, kind: 'methods', t: 'Choose methods by cost, speed and quality: work samples and structured interviews predict well; unstructured interviews and graphology poorly', x: 'Validity = how well scores predict job performance.' });
      const sc = H.CANDS.map(c => H.weighted(c[1], H.CWEIGHT));
      f.push({ s: 5, kind: 'score', sc, t: `Weighted scores (technical 40 %, others 20 %): ${H.CANDS.map((c, k) => `${c[0]} ${sc[k]}`).join(', ')} → offer ${H.CANDS[sc.indexOf(Math.max(...sc))][0]}`, x: 'Scoring against the job specification limits halo and horns effects.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'pyr') {
        const mx = fr.p[0];
        H.STAGES.forEach((n, k) => { const y = 20 + k * 78, show = k >= fr.upto, w = show ? Math.max(60, Math.sqrt(fr.p[k] / mx) * 760) : 0; if (show) { ctx.save(); ctx.fillStyle = VCS.rgba(SC[k], k === fr.upto ? 0.6 : 0.3); ctx.fillRect(500 - w / 2, y, w, 62); ctx.restore(); plot.label(ctx, `${n}: ${fr.p[k]}`, 500, y + 37, { size: 15, weight: 800, align: 'center', color: th.text }); } if (k < 4) plot.label(ctx, `× ${fr.rates[k]}`, 940, y + 70, { size: 12, weight: 700, align: 'right', color: show ? SC[k] : th.muted }); });
        head.innerHTML = `<span class="ht-pill">YIELD PYRAMID</span><span class="ht-pill b">${hires} hires</span><span class="ht-pill g">acceptance ${Math.round(acc * 100)} %</span>`;
      } else if (fr.kind === 'sources') {
        box(ctx, 30, 30, 450, 360, BLUE, '', '', th, 0.05); plot.label(ctx, 'INTERNAL', 255, 60, { size: 15, weight: 800, align: 'center', color: BLUE });
        ['job posting', 'referrals', 'skills inventory', 'replacement charts', 'former employees'].forEach((t, k) => box(ctx, 80, 85 + k * 50, 350, 38, BLUE, t, '', th, 0.18)); plot.label(ctx, '+ cheap, fast, motivating   − narrow pool', 255, 365, { size: 12, align: 'center', color: th.text });
        box(ctx, 520, 30, 450, 360, PURPLE, '', '', th, 0.05); plot.label(ctx, 'EXTERNAL', 745, 60, { size: 15, weight: 800, align: 'center', color: PURPLE });
        ['advertisements', 'employment agencies', 'job fairs', 'campus recruiting', 'e-recruitment'].forEach((t, k) => box(ctx, 570, 85 + k * 50, 350, 38, PURPLE, t, '', th, 0.18)); plot.label(ctx, '+ new skills and ideas   − cost, time', 745, 365, { size: 12, align: 'center', color: th.text });
        head.innerHTML = '<span class="ht-pill">SOURCES</span><span class="ht-pill b">internal</span><span class="ht-pill g">external</span>';
      } else if (fr.kind === 'aida') {
        const A = [['Attention', 'Build payment systems used by millions', BLUE], ['Interest', 'Join a 12-person platform team in a growing fintech', PURPLE], ['Desire', 'Competitive salary, hybrid work, learning budget', AMBER], ['Action', 'Apply with your CV by 31 January via our careers page', GREEN]];
        A.forEach(([t, s, c], k) => { const w = 900 - k * 120; box(ctx, 500 - w / 2, 25 + k * 95, w, 80, c, t, s, th, 0.2); });
        head.innerHTML = '<span class="ht-pill">ADVERT</span><span class="ht-pill b">AIDA</span><span class="ht-pill g">attract the right pool</span>';
      } else if (fr.kind === 'hurdles') {
        const st = [['screen', fr.p[0]], ['test', fr.p[1]], ['interview', fr.p[2]], ['assess + refs', fr.p[3]], ['offer accepted', fr.p[4]]];
        st.forEach(([t, n], k) => { const x = 60 + k * 190; ctx.save(); ctx.fillStyle = VCS.rgba(SC[k], 0.6); ctx.fillRect(x + 40, 150, 20, 120); ctx.restore(); plot.label(ctx, t, x + 50, 300, { size: 12, weight: 700, align: 'center', color: th.text }); plot.label(ctx, `${n} reach`, x + 50, 130, { size: 13, weight: 800, align: 'center', color: SC[k] });
          const dots = Math.min(40, n); for (let d = 0; d < dots; d++) plot.circle(ctx, x + 10 + (d % 8) * 10, 330 + Math.floor(d / 8) * 10, 3, SC[k], { fill: SC[k] }); });
        head.innerHTML = '<span class="ht-pill">HURDLES</span><span class="ht-pill b">filter in order</span><span class="ht-pill g">cheap first</span>';
      } else if (fr.kind === 'methods') {
        const L = { Low: 1, Medium: 2, High: 3, Fast: 1, Slow: 3, 'Very low': 0.5 };
        ['method', 'cost', 'speed (time)', 'quality'].forEach((h, k) => plot.label(ctx, h, k ? 330 + (k - 1) * 220 : 40, 30, { size: 13, weight: 800, color: th.text }));
        H.METHODS.forEach(([m, c, s, q], k) => { const y = 50 + k * 60; plot.label(ctx, m, 40, y + 28, { size: 13, color: th.text }); [[c, RED], [s, AMBER], [q, GREEN]].forEach(([v, col], j) => { ctx.save(); ctx.fillStyle = VCS.rgba(col, 0.6); ctx.fillRect(330 + j * 220, y + 10, L[v] * 55, 26); ctx.restore(); plot.label(ctx, v, 340 + j * 220 + L[v] * 55, y + 28, { size: 11, color: th.muted }); }); });
        head.innerHTML = '<span class="ht-pill">METHODS</span><span class="ht-pill b">cost · speed · quality</span><span class="ht-pill g">validity</span>';
      } else if (fr.kind === 'score') {
        const best = fr.sc.indexOf(Math.max(...fr.sc));
        H.CRITERIA.forEach((c, j) => plot.label(ctx, `${c} (${H.CWEIGHT[j]} %)`, 300 + j * 160, 40, { size: 12, weight: 800, align: 'center', color: th.text }));
        H.CANDS.forEach(([n, s], k) => { const y = 70 + k * 100, win = k === best; box(ctx, 20, y, 180, 70, win ? GREEN : SLATE, n, win ? 'offer' : '', th, win ? 0.25 : 0.08); s.forEach((v, j) => { ctx.save(); ctx.fillStyle = VCS.rgba([BLUE, PURPLE, AMBER, RED][j], 0.6); ctx.fillRect(240 + j * 160, y + 60 - v * 6, 120, v * 6); ctx.restore(); plot.label(ctx, String(v), 300 + j * 160, y + 54 - v * 6, { size: 12, weight: 700, align: 'center', color: th.text }); }); plot.label(ctx, String(fr.sc[k]), 930, y + 42, { size: 20, weight: 800, align: 'center', color: win ? GREEN : th.text }); });
        plot.label(ctx, 'weighted', 930, 50, { size: 11, align: 'center', color: th.muted });
        head.innerHTML = `<span class="ht-pill">SCORING</span><span class="ht-pill b">weights 40/20/20/20</span><span class="ht-pill g">${H.CANDS[best][0]}</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'hires needed', 1, 20, 1, hires, v => { hires = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)}`);
    kit.slider(ctrl, 'offer acceptance', 0.3, 1, 0.05, acc, v => { acc = Math.round(v * 100) / 100; kit.setFrames(build(), true); }, v => `${Math.round(v * 100)} %`);
    return { frames: build(), render };
  });
})();
