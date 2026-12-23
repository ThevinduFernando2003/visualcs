/* VisualCS simulation — usability evaluation: a cognitive walkthrough grid for a promo-code task, between-subjects dot plots with Welch's t-test, within-subjects paired lines with a paired t-test, a balanced Latin square for n conditions, and SUS scoring for one respondent (all computed by VCS.ueval) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('usability-evaluation', function (kit) {
    const E = VCS.ueval, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Walkthrough, experiments, counterbalancing and SUS');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    const STEPS = [['Open the basket', [1, 1, 1, 1]], ['Tap “More options”', [1, 0, 0, 1]], ['Type the promo code', [1, 1, 1, 1]], ['Tap “Apply”', [1, 1, 1, 0]]];
    let n = 4, ri = 0;
    function build() {
      const w = E.welch(E.A, E.B), p = E.paired(E.WA, E.WB), L = E.latin(n), s = E.sus(E.RESPONSES[ri]);
      return [
        { s: 1, ph: 'cw', t: 'Cognitive walkthrough: “apply a promo code”', x: 'For each action the evaluator asks the four questions. Step 2 fails twice: the code field is hidden under “More options”, so users will not see that the action exists or recognise it. Step 4 fails the feedback question because the price changes with no message.' },
        { s: 2, ph: 'between', t: `Between-subjects: Welch t = ${w.t.toFixed(2)}, p = ${w.p.toFixed(4)}`, x: 'Eight people used A and eight others used B. B’s mean is 12 s lower, but the variation between people is large, so the test statistic is moderate.' },
        { s: 3, ph: 'within', t: `Within-subjects: paired t = ${p.t.toFixed(2)}, p = ${p.p.toExponential(1)}`, x: 'The same eight people used both designs. The mean difference is smaller (5.9 s), but every line slopes down, and comparing each person with themselves removes between-person variation.' },
        { s: 4, ph: 'latin', t: `Balanced Latin square for ${n} conditions (${L.length} orders)`, x: n % 2 ? 'For an odd number of conditions, the square and its mirror image together balance which condition follows which.' : 'Each condition appears once in every position, and every condition directly follows every other exactly once, so order and carry-over effects cancel.' },
        { s: 5, ph: 'sus', t: `SUS respondent ${ri + 1}: ${s}`, x: 'Odd (positive) items score x − 1 and even (negative) items score 5 − x. The 0–40 sum is multiplied by 2.5. About 68 is average, and above 80 is excellent.', end: true }
      ];
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), w = E.welch(E.A, E.B), p = E.paired(E.WA, E.WB);
      head.innerHTML = `<span class="ht-pill">Welch t ${w.t.toFixed(2)}</span><span class="ht-pill b">paired t ${p.t.toFixed(2)}</span><span class="ht-pill g">SUS mean ${E.mean(E.RESPONSES.map(E.sus)).toFixed(1)}</span><span class="ht-pill">Latin ${n}×${n}</span>`;
      if (fr.ph === 'cw') {
        const x0 = 250, cw = 180, rh = 64;
        ['Effect = goal?', 'Action visible?', 'Recognised as right?', 'Feedback understood?'].forEach((q, k) => plot.label(ctx, q, x0 + k * cw + cw / 2, 40, { size: 12.5, weight: 800, align: 'center' }));
        STEPS.forEach(([st, ans], r) => { const y = 60 + r * rh; plot.label(ctx, `${r + 1}. ${st}`, x0 - 12, y + 36, { size: 13, weight: 800, align: 'right' }); ans.forEach((a, k) => { ctx.save(); ctx.fillStyle = VCS.rgba(a ? GREEN : RED, a ? 0.18 : 0.35); ctx.fillRect(x0 + k * cw + 4, y + 4, cw - 8, rh - 8); ctx.restore(); plot.label(ctx, a ? '✓ yes' : '✗ no', x0 + k * cw + cw / 2, y + 38, { size: 14, weight: 800, align: 'center', color: a ? GREEN : RED }); }); });
        calc.textContent = E.CW.map((q, k) => `Q${k + 1}: ${q}`).join(' · '); return;
      }
      if (fr.ph === 'between' || fr.ph === 'within') {
        const Y0 = 350, Ys = v => Y0 - (v - 40) * 6.5;
        [40, 50, 60, 70, 80].forEach(v => { plot.line(ctx, [[100, Ys(v)], [700, Ys(v)]], VCS.rgba(GREY, 0.3), 1); plot.label(ctx, `${v} s`, 92, Ys(v) + 4, { size: 11, align: 'right', color: th.muted }); });
        if (fr.ph === 'between') { [[E.A, 250, BLUE, 'Design A'], [E.B, 550, GREEN, 'Design B']].forEach(([d, x, c0, lab]) => { d.forEach((v, k) => plot.circle(ctx, x - 42 + k * 12, Ys(v), 6, c0, { fill: VCS.rgba(c0, 0.75) })); plot.line(ctx, [[x - 60, Ys(E.mean(d))], [x + 60, Ys(E.mean(d))]], c0, 3); plot.label(ctx, `${lab}: ${E.mean(d).toFixed(1)} s`, x, Y0 + 24, { size: 13, weight: 800, align: 'center', color: c0 }); }); }
        else { E.WA.forEach((v, k) => { const x = 160 + k * 66; plot.line(ctx, [[x, Ys(v)], [x + 30, Ys(E.WB[k])]], PURPLE, 2); plot.circle(ctx, x, Ys(v), 6, BLUE, { fill: BLUE }); plot.circle(ctx, x + 30, Ys(E.WB[k]), 6, GREEN, { fill: GREEN }); plot.label(ctx, `P${k + 1}`, x + 15, Y0 + 20, { size: 11, align: 'center', color: th.muted }); }); }
        const r = fr.ph === 'between' ? w : p;
        plot.label(ctx, fr.ph === 'between' ? 'Welch two-sample t-test' : 'paired t-test on differences', 740, 100, { size: 14, weight: 800, color: PURPLE });
        plot.label(ctx, `t = ${r.t.toFixed(3)}`, 740, 140, { size: 15, mono: true }); plot.label(ctx, `df = ${r.df.toFixed ? r.df.toFixed(2) : r.df}`, 740, 168, { size: 15, mono: true }); plot.label(ctx, `p = ${r.p < 0.001 ? r.p.toExponential(2) : r.p.toFixed(4)}`, 740, 196, { size: 15, mono: true }); plot.label(ctx, `mean diff = ${r.diff.toFixed(2)} s`, 740, 224, { size: 15, mono: true });
        calc.textContent = fr.ph === 'between' ? `A: ${E.A.join(', ')} · B: ${E.B.join(', ')}` : `differences: ${p.d.join(', ')}`; return;
      }
      if (fr.ph === 'latin') {
        const L = E.latin(n), lc = E.latinCheck(L), cs = Math.min(56, 300 / L.length), x0 = 120, y0 = 50, cols = [BLUE, GREEN, AMBER, PURPLE, RED, '#0891b2'];
        L.forEach((row, r) => { plot.label(ctx, `participant group ${r + 1}`, x0 - 10, y0 + r * cs + cs / 2 + 4, { size: 11, align: 'right', color: th.muted }); row.forEach((c, k) => { ctx.save(); ctx.fillStyle = VCS.rgba(cols[c], 0.75); ctx.fillRect(x0 + k * cs + 2, y0 + r * cs + 2, cs - 4, cs - 4); ctx.restore(); plot.label(ctx, 'ABCDEF'[c], x0 + k * cs + cs / 2, y0 + r * cs + cs / 2 + 5, { size: Math.min(16, cs * 0.4), weight: 800, align: 'center', color: '#fff' }); }); });
        for (let k = 0; k < n; k++) plot.label(ctx, `${k + 1}${['st', 'nd', 'rd'][k] || 'th'}`, x0 + k * cs + cs / 2, y0 - 10, { size: 11, align: 'center', color: th.muted });
        plot.label(ctx, `each condition once per position: ${lc.everyPos ? 'yes' : 'no'}`, 620, 120, { size: 14, weight: 800, color: GREEN }); plot.label(ctx, `ordered pairs covered: ${lc.pairs} of ${n * (n - 1)}`, 620, 150, { size: 14, color: th.text }); plot.label(ctx, `each pair at most ${lc.maxPair}×`, 620, 180, { size: 14, color: th.text });
        calc.textContent = L.map(r => r.map(c => 'ABCDEF'[c]).join('')).join(' / '); return;
      }
      const R = E.RESPONSES[ri];
      R.forEach((x, k) => { const y = 30 + k * 34, odd = k % 2 === 0, c = odd ? x - 1 : 5 - x; plot.label(ctx, `${k + 1}. ${E.SUS_ITEMS[k].length > 70 ? E.SUS_ITEMS[k].slice(0, 68) + '…' : E.SUS_ITEMS[k]}`, 30, y + 18, { size: 11.5, color: odd ? th.text : th.muted }); for (let v = 1; v <= 5; v++) plot.circle(ctx, 560 + v * 30, y + 14, 9, v === x ? (odd ? GREEN : RED) : GREY, { fill: v === x ? (odd ? GREEN : RED) : null, lw: 1.5 }); plot.label(ctx, `${odd ? `${x} − 1` : `5 − ${x}`} = ${c}`, 760, y + 18, { size: 12.5, mono: true }); ctx.save(); ctx.fillStyle = VCS.rgba(PURPLE, 0.7); ctx.fillRect(880, y + 6, c * 22, 18); ctx.restore(); });
      calc.textContent = `sum of contributions × 2.5 = ${E.sus(R)} · all respondents: ${E.RESPONSES.map(E.sus).join(', ')}`;
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'conditions (Latin square)', 2, 6, 1, n, v => { n = v; kit.setFrames(build(), true); }, v => String(v));
    kit.slider(ctrl, 'SUS respondent', 0, E.RESPONSES.length - 1, 1, ri, v => { ri = v; kit.setFrames(build(), true); }, v => `R${v + 1}`);
    return { frames: build(), render };
  });
})();
