/* VisualCS simulation — emotional intelligence: the low road (limbic) vs high road (cortex) pathway, behaviours sorted into the four-quadrant grid, a self-assessment profile with strongest and weakest quadrants, and an illustrative emotion-cooling curve with an intensity slider (all from VCS.emotint) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('emotional-intelligence', function (kit) {
    const E = VCS.emotint, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Seeing and managing emotions');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const QC = ['#2563eb', '#16a34a', '#d97706', '#7c3aed'], RED = '#dc2626';
    let A0 = 9;
    const p = E.profile();
    function build() {
      const f = [{ s: 2, ph: 'brain', t: 'Why emotions win the race: the limbic system reacts first', x: 'Sensory signals reach the limbic system (the amygdala) before the prefrontal cortex finishes processing them. A strong emotion can trigger fight-or-flight before thought catches up — an amygdala hijack.' }];
      E.BEHAVIOURS.forEach((b, k) => f.push({ s: E.quadrantOf(b) < 2 ? 3 : 4, ph: 'grid', k, t: `“${b}” → ${E.QUADS[E.quadrantOf(b)][0]}`, x: `${E.QUADS[E.quadrantOf(b)][1]} competence, ${E.QUADS[E.quadrantOf(b)][2].toLowerCase()}: ${E.QUADS[E.quadrantOf(b)][3]}.` }));
      f.push({ s: 5, ph: 'profile', t: `Self-assessment: strongest ${E.QUADS[p.strongest][0]}, weakest ${E.QUADS[p.weakest][0]}`, x: `Each quadrant sums three 1–5 ratings. Development focus: ${E.QUADS[p.weakest][4]}.` });
      f.push({ s: 3, ph: 'cool', t: `Intensity ${A0}: wait about ${E.coolTime(A0).toFixed(1)} s before responding`, x: 'In this illustrative model arousal fades exponentially after the trigger. Pausing until it drops below the threshold lets the rational brain take part. Move the slider.', end: true });
      return f;
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill">4 quadrants</span><span class="ht-pill b">weakest: ${E.QUADS[p.weakest][0]}</span><span class="ht-pill g">wait ${E.coolTime(A0).toFixed(1)} s</span>`;
      if (fr.ph === 'brain') {
        const box = (x, y, w, h, t, s, c) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.15); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h); ctx.restore(); plot.label(ctx, t, x + w / 2, y + h / 2 - 2, { size: 14, weight: 800, align: 'center', color: c }); plot.label(ctx, s, x + w / 2, y + h / 2 + 18, { size: 11.5, align: 'center' }); };
        box(40, 160, 170, 80, 'Senses', 'trigger: angry email', '#475569'); box(330, 260, 220, 90, 'Limbic system', 'amygdala — “I feel here”', RED); box(700, 50, 260, 90, 'Prefrontal cortex', '“I think rationally here”', QC[0]); box(700, 260, 260, 90, 'Response', 'react or respond?', QC[3]);
        plot.arrow(ctx, 210, 210, 330, 290, RED, { w: 3 }); plot.label(ctx, 'fast “low road”', 250, 278, { size: 12, weight: 800, color: RED });
        plot.arrow(ctx, 210, 190, 700, 95, QC[0], { w: 2 }); plot.label(ctx, 'slower “high road”', 420, 128, { size: 12, weight: 800, color: QC[0] });
        plot.arrow(ctx, 550, 305, 700, 305, RED, { w: 3 }); plot.arrow(ctx, 830, 140, 830, 260, QC[0], { w: 2 }); plot.label(ctx, 'EI = strong connections', 840, 206, { size: 12, weight: 700, color: QC[0] });
        calc.textContent = 'Amygdala hijack: the limbic reaction drives the response before the cortex can weigh it'; return;
      }
      if (fr.ph === 'grid') {
        E.QUADS.forEach(([n, comp, sd], q) => { const x = q % 2 ? 520 : 100, y = q < 2 ? 40 : 210, on = E.quadrantOf(E.BEHAVIOURS[fr.k]) === q; ctx.save(); ctx.fillStyle = VCS.rgba(QC[q], on ? 0.75 : 0.1); ctx.fillRect(x, y, 400, 150); ctx.restore(); plot.label(ctx, n, x + 200, y + 34, { size: 16, weight: 800, align: 'center', color: on ? '#fff' : QC[q] }); plot.label(ctx, `${comp} · ${sd}`, x + 200, y + 58, { size: 12, align: 'center', color: on ? '#fff' : th.muted }); });
        E.BEHAVIOURS.slice(0, fr.k + 1).forEach((b, k) => { const q = E.quadrantOf(b), x = q % 2 ? 520 : 100, y = q < 2 ? 40 : 210; plot.label(ctx, b.length > 52 ? b.slice(0, 51) + '…' : b, x + 200, y + 100, { size: 11.5, weight: k === fr.k ? 800 : 500, align: 'center', color: k === fr.k ? '#fff' : th.text }); });
        plot.label(ctx, 'self', 60, 112, { size: 12, weight: 700, align: 'center', color: th.muted }); plot.label(ctx, '(personal', 60, 128, { size: 10.5, align: 'center', color: th.muted }); plot.label(ctx, 'competence)', 60, 142, { size: 10.5, align: 'center', color: th.muted }); plot.label(ctx, 'others', 60, 282, { size: 12, weight: 700, align: 'center', color: th.muted }); plot.label(ctx, '(social)', 60, 298, { size: 10.5, align: 'center', color: th.muted });
        calc.textContent = `${E.BEHAVIOURS[fr.k]} → ${E.QUADS[E.quadrantOf(E.BEHAVIOURS[fr.k])][0]}`; return;
      }
      if (fr.ph === 'profile') {
        E.QUADS.forEach(([n], q) => { const y = 50 + q * 80, w = p.pct[q] / 100 * 520, on = q === p.weakest || q === p.strongest; ctx.save(); ctx.fillStyle = VCS.rgba(QC[q], 0.12); ctx.fillRect(330, y, 520, 50); ctx.fillStyle = VCS.rgba(QC[q], on ? 0.85 : 0.55); ctx.fillRect(330, y, w, 50); ctx.restore(); plot.label(ctx, n, 320, y + 31, { size: 14, weight: 800, align: 'right', color: QC[q] }); plot.label(ctx, `${p.tot[q]}/15 · ${p.pct[q]}%${q === p.strongest ? ' — strongest' : q === p.weakest ? ' — focus here' : ''}`, 340 + w, y + 31, { size: 12.5, weight: 800 }); });
        calc.textContent = `totals ${p.tot.join(', ')} of 15 · focus: ${E.QUADS[p.weakest][0]} — ${E.QUADS[p.weakest][4]}`; return;
      }
      const X = t => 100 + t / 12 * 800, Y = a => 350 - a / 10 * 300;
      plot.line(ctx, [[100, 350], [900, 350]], th.axis, 1.5); plot.line(ctx, [[100, 350], [100, 40]], th.axis, 1.5);
      [0, 2, 4, 6, 8, 10, 12].forEach(t => plot.label(ctx, `${t} s`, X(t), 370, { size: 11, align: 'center', color: th.muted })); [0, 5, 10].forEach(a => plot.label(ctx, `${a}`, 92, Y(a) + 4, { size: 11, align: 'right', color: th.muted }));
      plot.label(ctx, 'emotional arousal (illustrative)', 110, 34, { size: 12, color: th.muted });
      const pts = []; for (let t = 0; t <= 12; t += 0.1) pts.push([X(t), Y(E.arousal(A0, t))]); plot.line(ctx, pts, RED, 3);
      plot.line(ctx, [[100, Y(E.THRESH)], [900, Y(E.THRESH)]], QC[1], 1.5, [5, 4]); plot.label(ctx, 'threshold: the cortex can join in', 896, Y(E.THRESH) - 8, { size: 12, weight: 700, align: 'right', color: QC[1] });
      const tc = E.coolTime(A0); ctx.save(); ctx.fillStyle = VCS.rgba(RED, 0.08); ctx.fillRect(100, 40, X(tc) - 100, 310); ctx.restore(); plot.line(ctx, [[X(tc), 350], [X(tc), 40]], QC[3], 2, [4, 3]); plot.label(ctx, tc > 0 ? `respond after ${tc.toFixed(1)} s` : 'calm enough now', X(tc) + 8, 70, { size: 13, weight: 800, color: QC[3] });
      calc.textContent = `A(t) = ${A0} e^(−t/4) · t* = 4 ln(${A0}/3) = ${tc.toFixed(2)} s (a teaching model: pause, breathe, then reply)`;
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'emotion intensity A₀', 1, 10, 1, A0, v => { A0 = v; kit.setFrames(build(), true); }, v => `${v}/10`);
    return { frames: build(), render };
  });
})();
