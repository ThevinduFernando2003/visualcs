/* VisualCS simulation — perception and individual decisions: the four-step perception process, grouping and closure, Kelley's three attribution cues for four lateness cases, a halo effect, anchoring, the prospect-theory value curve, escalation of commitment, and confirmation-biased belief updating with a slider for the weight on contrary evidence (all from VCS.ob) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('perception-attribution', function (kit) {
    const O = VCS.ob, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Perception, attribution and decision biases');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', PURPLE = '#7c3aed', GREEN = '#16a34a', AMBER = '#d97706', RED = '#dc2626', SLATE = '#475569';
    let w = 0.5;
    const STEPS = [['Receive', 'senses: sight, sound, touch…'], ['Select', 'size, intensity, contrast, motion · needs, expectations'], ['Organise', 'grouping, closure, simplification'], ['Interpret', 'meaning — and judgement']];
    const HALO = { skills: ['Technical depth', 'Code quality', 'Testing', 'Documentation'], truth: [3, 2.5, 2, 3], like: 5, k: 0.45 };
    function build() {
      const f = [];
      STEPS.forEach((s, k) => f.push({ s: k < 2 ? 0 : 1, ph: 'proc', k, t: `Perception step ${k + 1}: ${s[0]} — ${s[1]}`, x: 'We organise and interpret sensations to give meaning to our environment; behaviour follows the perceived world, not the real one.' }));
      f.push({ s: 1, ph: 'gest', t: 'Organising stimuli: grouping by proximity and similarity, closure of gaps', x: 'We group nearby or similar things and fill in missing information from experience — useful, but it is how stereotypes and assumptions creep in.' });
      O.ATTR_CASES.forEach((c, k) => { const a = O.attribute(c[1], c[2], c[3]); f.push({ s: 2, ph: 'attr', k, t: `${c[0]} → ${a.verdict}`, x: 'Kelley: high distinctiveness and high consensus point to the situation (external); high consistency points to the person (internal). Beware the fundamental attribution error and the self-serving bias.' }); });
      f.push({ s: 3, ph: 'halo', t: 'Halo effect: a likeable candidate’s ratings drift towards “5” on every skill', x: 'One strong impression colours everything else. Contrast effects, selective perception, social identity and stereotyping are other shortcuts.' });
      f.push({ s: 4, ph: 'anchor', t: `Anchoring: the same own view (300) becomes ${O.anchored(500, 300)} or ${O.anchored(100, 300)} depending on the first number`, x: 'People adjust from an anchor, but not far enough. Generate your own estimate before hearing anyone else’s.' });
      f.push({ s: 4, ph: 'pt', t: `Loss aversion: a 50/50 bet of +110 / −100 has EV +5 but prospect value ${O.gamble(110, 100).v} → rejected`, x: 'Losses loom about 2.25 times larger than gains (Tversky & Kahneman, 1992). This bet needs a win of about 252 to feel worth it.' });
      f.push({ s: 5, ph: 'esc', t: 'Escalation of commitment: Rs 8 M sunk, Rs 5 M more to get Rs 4 M back → stop', x: 'Sunk costs are gone whatever you decide. Compare only future costs and benefits; set kill criteria in advance.' });
      f.push({ s: 5, ph: 'belief', t: `Confirmation bias: weight on contrary evidence ${w} → belief ends at ${O.beliefs(0.6, 2, w).slice(-1)[0]} (unbiased ${O.beliefs(0.6, 2, 1).slice(-1)[0]})`, x: 'Each piece of evidence doubles or halves the odds. A reader who discounts disconfirming evidence stays confident despite the facts. Move the slider.', end: true });
      return f;
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill">receive → select → organise → interpret</span><span class="ht-pill b">w ${w}</span>`;
      if (fr.ph === 'proc') {
        STEPS.forEach(([n, d], k) => { const x = 30 + k * 245, on = k <= fr.k; ctx.save(); ctx.fillStyle = VCS.rgba([SLATE, BLUE, PURPLE, GREEN][k], on ? 0.8 : 0.1); ctx.fillRect(x, 120, 215, 130); ctx.restore(); plot.label(ctx, n, x + 107, 175, { size: 20, weight: 800, align: 'center', color: on ? '#fff' : th.muted }); const parts = d.split(' · '); parts.forEach((p, q) => plot.label(ctx, p, x + 107, 205 + q * 18, { size: 11, align: 'center', color: on ? '#fff' : th.muted })); if (k < 3) plot.arrow(ctx, x + 217, 185, x + 243, 185, th.text, { w: 2 }); });
        plot.label(ctx, 'perceiver (needs, expectations) · target (loud, similar) · situation (time, place)', 500, 320, { size: 13, weight: 700, align: 'center', color: th.muted });
        calc.textContent = 'perceived reality ≠ objective reality'; return;
      }
      if (fr.ph === 'gest') {
        for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) plot.circle(ctx, 70 + c * 30 + (c >= 3 ? 50 : 0), 110 + r * 30, 9, c >= 3 ? BLUE : AMBER, { fill: c >= 3 ? BLUE : AMBER });
        plot.label(ctx, 'proximity + similarity → two groups', 190, 260, { size: 13, weight: 700, align: 'center' });
        ctx.save(); ctx.strokeStyle = th.text; ctx.lineWidth = 6; for (let a = 0; a < 8; a++) { ctx.beginPath(); ctx.arc(560, 170, 80, a * Math.PI / 4 + 0.15, (a + 1) * Math.PI / 4 - 0.15); ctx.stroke(); } ctx.restore();
        plot.label(ctx, 'closure: we see a circle', 560, 290, { size: 13, weight: 700, align: 'center' });
        plot.label(ctx, '“They came from the same site → they must be alike”', 830, 170, { size: 12.5, weight: 700, align: 'center', color: RED });
        plot.label(ctx, 'grouping people = the root of stereotyping', 830, 200, { size: 12, align: 'center', color: th.muted });
        calc.textContent = 'organising: grouping (similarity, proximity) · closure (fill gaps) · simplification'; return;
      }
      if (fr.ph === 'attr') {
        const [desc, D, Cn, Cs] = O.ATTR_CASES[fr.k], a = O.attribute(D, Cn, Cs);
        const cue = (y, n, hi, pointsIn) => { ctx.save(); ctx.fillStyle = VCS.rgba(pointsIn ? RED : BLUE, 0.15); ctx.fillRect(60, y, 520, 70); ctx.restore(); plot.label(ctx, n, 80, y + 30, { size: 16, weight: 800 }); plot.label(ctx, hi ? 'HIGH' : 'LOW', 330, y + 30, { size: 16, weight: 800, color: hi ? GREEN : AMBER }); plot.label(ctx, `→ points ${pointsIn ? 'inside (person)' : 'outside (situation)'}`, 400, y + 30, { size: 13, weight: 700, color: pointsIn ? RED : BLUE }); plot.label(ctx, ['acts this way in other situations?', 'do others act the same?', 'acts this way over time?'][(y - 70) / 90], 80, y + 54, { size: 11.5, color: th.muted }); };
        cue(70, 'Distinctiveness', D, !D); cue(160, 'Consensus', Cn, !Cn); cue(250, 'Consistency', Cs, Cs);
        plot.label(ctx, desc, 500, 40, { size: 13, weight: 700, align: 'center' });
        const cx = 800, cy = 220; plot.circle(ctx, cx, cy, 90, a.verdict === 'Internal' ? RED : BLUE, { fill: VCS.rgba(a.verdict === 'Internal' ? RED : BLUE, 0.8) }); plot.label(ctx, a.verdict, cx, cy, { size: 22, weight: 800, align: 'center', color: '#fff' }); plot.label(ctx, `${a.internal}/3 internal cues`, cx, cy + 26, { size: 13, align: 'center', color: '#fff' });
        calc.textContent = `distinctiveness ${D ? 'high' : 'low'}, consensus ${Cn ? 'high' : 'low'}, consistency ${Cs ? 'high' : 'low'} → ${a.verdict.toLowerCase()} attribution`; return;
      }
      if (fr.ph === 'halo') {
        const rated = HALO.truth.map(t => +(t + HALO.k * (HALO.like - t)).toFixed(2));
        HALO.skills.forEach((n, k) => { const y = 70 + k * 80; ctx.save(); ctx.fillStyle = VCS.rgba(SLATE, 0.5); ctx.fillRect(260, y, HALO.truth[k] * 120, 28); ctx.fillStyle = VCS.rgba(AMBER, 0.8); ctx.fillRect(260, y + 32, rated[k] * 120, 28); ctx.restore(); plot.label(ctx, n, 250, y + 36, { size: 13, weight: 700, align: 'right' }); plot.label(ctx, `actual ${HALO.truth[k]}`, 268 + HALO.truth[k] * 120, y + 20, { size: 12 }); plot.label(ctx, `rated ${rated[k]}`, 268 + rated[k] * 120, y + 52, { size: 12, weight: 800, color: AMBER }); });
        plot.label(ctx, 'likeability 5/5 ✨', 880, 40, { size: 14, weight: 800, align: 'right', color: AMBER });
        calc.textContent = `rated = actual + ${HALO.k}(likeability − actual) → every skill inflated · counter: structured, criterion-by-criterion scoring`; return;
      }
      if (fr.ph === 'anchor') {
        const X = v => 100 + v * 1.4;
        [[500, AMBER, 90], [100, BLUE, 250]].forEach(([A, c, y]) => { const e = O.anchored(A, 300); plot.line(ctx, [[X(0), y], [X(600), y]], th.axis, 1.5); plot.circle(ctx, X(A), y, 10, c, { fill: c }); plot.label(ctx, `anchor ${A}`, X(A), y - 18, { size: 12.5, weight: 800, align: 'center', color: c }); plot.circle(ctx, X(300), y, 8, GREEN, { fill: VCS.rgba(GREEN, 0.4) }); plot.label(ctx, 'own view 300', X(300), y + 30, { size: 12, align: 'center', color: GREEN }); plot.arrow(ctx, X(A), y, X(e), y, c, { w: 3 }); plot.circle(ctx, X(e), y, 8, RED, { fill: RED }); plot.label(ctx, `estimate ${e}`, X(e), y + 50, { size: 13, weight: 800, align: 'center', color: RED }); });
        calc.textContent = `estimate = anchor + 0.6(300 − anchor): 500 → ${O.anchored(500, 300)}, 100 → ${O.anchored(100, 300)}`; return;
      }
      if (fr.ph === 'pt') {
        const X = x => 500 + x * 2.6, Y = v => 200 - v * 1.25;
        plot.line(ctx, [[X(-160), Y(0)], [X(160), Y(0)]], th.axis, 1.5); plot.line(ctx, [[X(0), Y(-130)], [X(0), Y(90)]], th.axis, 1.5);
        const pts = []; for (let x = -150; x <= 150; x += 2) pts.push([X(x), Y(O.pv(x))]); plot.line(ctx, pts, PURPLE, 3);
        plot.line(ctx, [[X(110), Y(0)], [X(110), Y(O.pv(110))]], GREEN, 2, [5, 3]); plot.line(ctx, [[X(-100), Y(0)], [X(-100), Y(O.pv(-100))]], RED, 2, [5, 3]);
        plot.label(ctx, `v(+110) = ${O.pv(110).toFixed(1)}`, X(110) + 8, Y(O.pv(110)) - 6, { size: 12.5, weight: 800, color: GREEN }); plot.label(ctx, `v(−100) = ${O.pv(-100).toFixed(1)}`, X(-100) + 8, Y(O.pv(-100)) + 16, { size: 12.5, weight: 800, color: RED });
        plot.label(ctx, 'gains', X(150), Y(0) - 8, { size: 12, align: 'right', color: th.muted }); plot.label(ctx, 'losses', X(-150), Y(0) - 8, { size: 12, color: th.muted }); plot.label(ctx, 'value', X(0) + 6, Y(90), { size: 12, color: th.muted });
        const g = O.gamble(110, 100); calc.textContent = `0.5·${O.pv(110).toFixed(2)} + 0.5·(${O.pv(-100).toFixed(2)}) = ${g.v} < 0 → reject, though EV = +${g.ev}`; return;
      }
      if (fr.ph === 'esc') {
        const bar = (x, v, c, n, y0 = 330) => { const h = Math.abs(v) * 30; ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.8); ctx.fillRect(x, v >= 0 ? y0 - h : y0, 120, h); ctx.restore(); plot.label(ctx, `${v > 0 ? '' : ''}${v}`, x + 60, v >= 0 ? y0 - h - 8 : y0 + h + 18, { size: 15, weight: 800, align: 'center' }); plot.label(ctx, n, x + 60, 405, { size: 12.5, weight: 700, align: 'center' }); };
        plot.line(ctx, [[60, 330], [940, 330]], th.axis, 1.5);
        bar(90, 8, '#94a3b8', 'already spent (sunk)'); bar(300, -5, RED, 'cost to finish'); bar(500, 4, GREEN, 'payoff'); bar(720, -1, RED, 'continue: 4 − 5');
        plot.label(ctx, 'IGNORE', 150, 60, { size: 16, weight: 800, align: 'center', color: th.muted }); plot.line(ctx, [[90, 80], [210, 320]], RED, 3); plot.line(ctx, [[210, 80], [90, 320]], RED, 3);
        plot.label(ctx, 'stop: 0 > −1 → STOP', 780, 60, { size: 16, weight: 800, align: 'center', color: GREEN });
        calc.textContent = 'escalation is most likely when the decision-maker feels personally responsible — separate the initiator from the reviewer'; return;
      }
      const b1 = O.beliefs(0.6, 2, 1), bw = O.beliefs(0.6, 2, w), X = k => 100 + k * 92, Y = p => 380 - p * 330;
      plot.line(ctx, [[80, Y(0)], [940, Y(0)]], th.axis, 1.5); [0, 0.25, 0.5, 0.75, 1].forEach(p => { plot.line(ctx, [[80, Y(p)], [940, Y(p)]], VCS.rgba('#94a3b8', 0.25), 1); plot.label(ctx, String(p), 72, Y(p) + 4, { size: 11, align: 'right', color: th.muted }); });
      O.EVIDENCE.forEach((e, k) => { plot.label(ctx, e > 0 ? '＋' : '－', X(k + 1), Y(0) + 22, { size: 16, weight: 800, align: 'center', color: e > 0 ? GREEN : RED }); });
      plot.line(ctx, b1.map((p, k) => [X(k), Y(p)]), BLUE, 3); plot.line(ctx, bw.map((p, k) => [X(k), Y(p)]), AMBER, 3, [7, 4]);
      plot.label(ctx, `unbiased → ${b1[b1.length - 1]}`, X(8) + 6, Y(b1[8]) + 4, { size: 12.5, weight: 800, color: BLUE }); plot.label(ctx, `biased → ${bw[bw.length - 1]}`, X(8) + 6, Y(bw[8]) - 8, { size: 12.5, weight: 800, color: AMBER });
      plot.label(ctx, 'P(project succeeds)', 90, 30, { size: 12, color: th.muted });
      calc.textContent = `log-odds += ±ln 2 per item; contrary items weighted ${w} → ${bw[bw.length - 1]} vs ${b1[b1.length - 1]}`;
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'weight on contrary evidence', 0, 1, 0.1, w, v => { w = Math.round(v * 10) / 10; kit.setFrames(build(), true); }, v => `${(+v).toFixed(1)}`);
    return { frames: build(), render };
  });
})();
