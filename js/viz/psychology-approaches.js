/* VisualCS simulation — approaches in psychology: one behaviour explained five ways, Freud's iceberg and id/ego/superego, defence mechanisms, Rescorla–Wagner acquisition and extinction with a learning-rate slider, the operant 2×2, Maslow's hierarchy and the approaches placed on the nature–nurture and free-will debates (all from VCS.psyappr) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('psychology-approaches', function (kit) {
    const P = VCS.psyappr, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Five lenses on behaviour');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const COL = { Psychodynamic: '#7c3aed', Biological: '#dc2626', Behavioural: '#d97706', Cognitive: '#2563eb', Humanistic: '#16a34a', Unclear: '#64748b' };
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed';
    let k = 0.3;
    const trialsTo90 = kk => Math.ceil(Math.log(0.1) / Math.log(1 - kk));
    function build() {
      const f = [];
      P.EXPLAIN.forEach((e, q) => f.push({ s: 0, ph: 'which', q, t: `“${e}” → ${P.approachOf(e)}`, x: 'Each approach looks for a different kind of cause. The wording of an explanation shows which lens is being used.' }));
      f.push({ s: 1, ph: 'ice', t: 'Freud’s topographic model: most of the mind is below the surface', x: 'The conscious holds current awareness, the preconscious what can be recalled, and the unconscious the repressed wishes and memories that still drive behaviour.' });
      f.push({ s: 1, ph: 'struct', t: 'Id, ego and superego', x: 'The id demands pleasure now, the superego demands moral perfection, and the ego negotiates with reality. Anxiety arises when the ego cannot balance them.' });
      P.DEFENCES.forEach(([n, d, e], q) => f.push({ s: 1, ph: 'def', q, t: `Defence mechanism: ${n}`, x: `${d}. Example: ${e}.` }));
      f.push({ s: 3, ph: 'rw', t: `Classical conditioning (k = ${k}): 90% learned after ${trialsTo90(k)} trials`, x: 'Each pairing of bell and food moves the association V a fraction k of the remaining way to the maximum. When the food stops (trial 11), the same rule drives extinction. Move the slider.' });
      P.OPERANT_EG.forEach(([n, a, pl], q) => f.push({ s: 3, ph: 'op', q, t: `${n} → ${P.operant(a, pl)}`, x: `A stimulus is ${a ? 'added' : 'removed'} and it is ${pl ? 'pleasant' : 'unpleasant'}, so the ${P.effect(P.operant(a, pl))}.` }));
      f.push({ s: 5, ph: 'maslow', t: `Maslow: with physiological and safety needs met, ${P.motivating([true, true, false, false, false])} motivates`, x: 'The lowest unmet need drives behaviour. Rogers added that growth needs congruence between self-image and ideal self, helped by unconditional positive regard.' });
      f.push({ s: 5, ph: 'debate', t: 'Where the approaches stand on nature–nurture and free will', x: 'Biological explanations sit at the nature end, behavioural at the nurture end; humanistic psychology alone stresses free will. Modern psychology combines them in a biopsychosocial view.', end: true });
      return f;
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill">5 approaches</span><span class="ht-pill b">k = ${k}</span><span class="ht-pill g">90% in ${trialsTo90(k)} trials</span>`;
      if (fr.ph === 'which') {
        P.APPROACHES.forEach(([n], q) => { const x = 30 + q * 192, on = P.approachOf(P.EXPLAIN[fr.q]) === n; ctx.save(); ctx.fillStyle = VCS.rgba(COL[n], on ? 0.8 : 0.12); ctx.fillRect(x, 240, 178, 70); ctx.restore(); plot.label(ctx, n, x + 89, 282, { size: 14, weight: 800, align: 'center', color: on ? '#fff' : COL[n] }); });
        plot.label(ctx, `“${P.EXPLAIN[fr.q]}”`, 500, 110, { size: 16, weight: 800, align: 'center' });
        const idx = P.APPROACHES.findIndex(a => a[0] === P.approachOf(P.EXPLAIN[fr.q])); plot.arrow(ctx, 500, 130, 119 + idx * 192, 232, RED, { w: 2 });
        calc.textContent = `${P.approachOf(P.EXPLAIN[fr.q])}: ${P.APPROACHES[idx][3]}`; return;
      }
      if (fr.ph === 'ice') {
        ctx.save(); ctx.fillStyle = VCS.rgba(BLUE, 0.12); ctx.fillRect(0, 120, 1000, 280); ctx.restore(); plot.line(ctx, [[0, 120], [1000, 120]], BLUE, 2); plot.label(ctx, 'surface of awareness', 980, 112, { size: 11.5, align: 'right', color: BLUE });
        ctx.save(); ctx.beginPath(); ctx.moveTo(420, 40); ctx.lineTo(500, 40); ctx.lineTo(560, 120); ctx.lineTo(680, 380); ctx.lineTo(240, 380); ctx.lineTo(360, 120); ctx.closePath(); ctx.fillStyle = VCS.rgba('#e2e8f0', 0.9); ctx.fill(); ctx.strokeStyle = '#94a3b8'; ctx.stroke(); ctx.restore();
        [['Conscious · current awareness', 80], ['Preconscious · can be recalled', 160], ['Unconscious · repressed wishes, memories, instincts', 290]].forEach(([n, y], q) => plot.label(ctx, n, 470, y, { size: 13.5, weight: 800, align: 'center', color: [GREEN, AMBER, PURPLE][q] }));
        plot.line(ctx, [[260, 130], [640, 130]], '#94a3b8', 1, [4, 4]); plot.line(ctx, [[300, 210], [620, 210]], '#94a3b8', 1, [4, 4]);
        calc.textContent = 'The iceberg is a metaphor: the visible tip is the conscious mind; the hidden bulk drives dreams, slips and symptoms'; return;
      }
      if (fr.ph === 'struct') {
        [[200, 'Id', 'pleasure principle', RED], [500, 'Ego', 'reality principle', BLUE], [800, 'Superego', 'morality principle', PURPLE]].forEach(([x, n, p, c]) => { plot.circle(ctx, x, 190, 80, c, { fill: VCS.rgba(c, 0.15), lw: 2.5 }); plot.label(ctx, n, x, 186, { size: 18, weight: 800, align: 'center', color: c }); plot.label(ctx, p, x, 210, { size: 12, align: 'center' }); });
        plot.arrow(ctx, 290, 190, 410, 190, RED, { w: 2 }); plot.arrow(ctx, 710, 190, 590, 190, PURPLE, { w: 2 }); plot.label(ctx, '“I want it now”', 350, 170, { size: 11.5, align: 'center', color: RED }); plot.label(ctx, '“That is wrong”', 650, 170, { size: 11.5, align: 'center', color: PURPLE });
        plot.label(ctx, 'reality / the outside world', 500, 340, { size: 13, weight: 700, align: 'center' }); plot.arrow(ctx, 500, 275, 500, 320, BLUE, { w: 2 });
        calc.textContent = 'Ego balances id, superego and reality; when it cannot, anxiety → defence mechanisms'; return;
      }
      if (fr.ph === 'def') {
        P.DEFENCES.forEach(([n, d], q) => { const x = 20 + (q % 4) * 242, y = 40 + Math.floor(q / 4) * 150, on = q === fr.q; ctx.save(); ctx.fillStyle = VCS.rgba(PURPLE, on ? 0.75 : 0.08); ctx.fillRect(x, y, 228, 130); ctx.restore(); plot.label(ctx, n, x + 114, y + 30, { size: 14, weight: 800, align: 'center', color: on ? '#fff' : PURPLE }); const words = d.split(' '); let line = '', ly = y + 56; words.forEach(w => { if ((line + w).length > 30) { plot.label(ctx, line, x + 114, ly, { size: 11.5, align: 'center', color: on ? '#fff' : th.text }); line = ''; ly += 18; } line += w + ' '; }); plot.label(ctx, line, x + 114, ly, { size: 11.5, align: 'center', color: on ? '#fff' : th.text }); });
        plot.label(ctx, `Example: ${P.DEFENCES[fr.q][2]}`, 500, 370, { size: 14, weight: 700, align: 'center', color: RED });
        calc.textContent = `${P.DEFENCES[fr.q][0]} — ${P.DEFENCES[fr.q][1]}`; return;
      }
      if (fr.ph === 'rw') {
        const V = P.rescorla(k, 10, 10), X = t => 100 + t / 20 * 800, Y = v => 350 - v * 300;
        plot.line(ctx, [[100, 350], [900, 350]], th.axis, 1.5); plot.line(ctx, [[100, 350], [100, 40]], th.axis, 1.5);
        ctx.save(); ctx.fillStyle = VCS.rgba(GREEN, 0.07); ctx.fillRect(X(0), 40, X(10) - X(0), 310); ctx.fillStyle = VCS.rgba(RED, 0.07); ctx.fillRect(X(10), 40, X(20) - X(10), 310); ctx.restore();
        plot.label(ctx, 'acquisition: bell + food (λ = 1)', X(5), 60, { size: 12.5, weight: 800, align: 'center', color: GREEN }); plot.label(ctx, 'extinction: bell alone (λ = 0)', X(15), 60, { size: 12.5, weight: 800, align: 'center', color: RED });
        [0, 5, 10, 15, 20].forEach(t => plot.label(ctx, `${t}`, X(t), 370, { size: 11, align: 'center', color: th.muted })); [0, 0.5, 1].forEach(v => plot.label(ctx, `${v}`, 92, Y(v) + 4, { size: 11, align: 'right', color: th.muted }));
        plot.label(ctx, 'trial', 900, 390, { size: 12, align: 'right', color: th.muted }); plot.label(ctx, 'association V', 110, 34, { size: 12, color: th.muted });
        plot.line(ctx, V.map((v, t) => [X(t), Y(v)]), AMBER, 3); V.forEach((v, t) => plot.point(ctx, X(t), Y(v), 'circle', AMBER, 4));
        plot.line(ctx, [[100, Y(0.9)], [900, Y(0.9)]], th.muted, 1, [4, 4]); plot.label(ctx, '90%', 904, Y(0.9) + 4, { size: 11, color: th.muted });
        calc.textContent = `ΔV = ${k}(λ − V) · V₁₀ = ${V[10].toFixed(3)} · V₂₀ = ${V[20].toFixed(3)} · 90% after ${trialsTo90(k)} trials`; return;
      }
      if (fr.ph === 'op') {
        const cells = [[true, true], [true, false], [false, true], [false, false]];
        plot.label(ctx, 'pleasant stimulus', 400, 50, { size: 13, weight: 800, align: 'center' }); plot.label(ctx, 'unpleasant stimulus', 700, 50, { size: 13, weight: 800, align: 'center' });
        plot.label(ctx, 'add (positive)', 230, 130, { size: 13, weight: 800, align: 'right' }); plot.label(ctx, 'remove (negative)', 230, 270, { size: 13, weight: 800, align: 'right' });
        const [, a0, p0] = P.OPERANT_EG[fr.q];
        cells.forEach(([a, pl]) => { const x = pl ? 260 : 560, y = a ? 70 : 210, n = P.operant(a, pl), on = a === a0 && pl === p0, c = n.includes('reinforcement') ? GREEN : RED; ctx.save(); ctx.fillStyle = VCS.rgba(c, on ? 0.75 : 0.12); ctx.fillRect(x, y, 280, 120); ctx.restore(); plot.label(ctx, n, x + 140, y + 54, { size: 15, weight: 800, align: 'center', color: on ? '#fff' : c }); plot.label(ctx, P.effect(n), x + 140, y + 80, { size: 12, align: 'center', color: on ? '#fff' : th.muted }); });
        plot.label(ctx, P.OPERANT_EG[fr.q][0], 500, 372, { size: 14, weight: 800, align: 'center', color: BLUE });
        calc.textContent = `${P.OPERANT_EG[fr.q][0]} → ${P.operant(a0, p0)} → ${P.effect(P.operant(a0, p0))}`; return;
      }
      if (fr.ph === 'maslow') {
        const sat = [true, true, false, false, false];
        P.MASLOW.forEach((m, q) => { const y = 330 - q * 62, w = 640 - q * 115; ctx.save(); ctx.fillStyle = VCS.rgba(sat[q] ? GREEN : q === 2 ? AMBER : '#94a3b8', sat[q] ? 0.5 : q === 2 ? 0.75 : 0.2); ctx.fillRect(500 - w / 2, y, w, 56); ctx.restore(); plot.label(ctx, m + (sat[q] ? ' ✓' : q === 2 ? ' ← motivating now' : ''), 500, y + 34, { size: 14, weight: 800, align: 'center', color: q === 2 ? '#fff' : th.text }); });
        calc.textContent = `lowest unmet need: ${P.motivating(sat)} · deficiency needs (bottom four) vs growth need (self-actualisation)`; return;
      }
      const X = v => 500 + v * 380, Y = v => 200 - v * 150;
      plot.line(ctx, [[120, 200], [880, 200]], th.axis, 1.5); plot.line(ctx, [[500, 40], [500, 360]], th.axis, 1.5);
      plot.label(ctx, 'nurture', 120, 222, { size: 12, color: th.muted }); plot.label(ctx, 'nature', 880, 222, { size: 12, align: 'right', color: th.muted }); plot.label(ctx, 'determinism', 510, 40, { size: 12, color: th.muted }); plot.label(ctx, 'free will', 510, 366, { size: 12, color: th.muted });
      P.APPROACHES.forEach(([n, , , , , , nat, det], q) => { plot.point(ctx, X(nat), Y(det), 'circle', COL[n], 10); plot.label(ctx, n, X(nat) + (nat > 0.7 ? -14 : 14), Y(det) + (q === 0 ? -14 : 5), { size: 13, weight: 800, align: nat > 0.7 ? 'right' : 'left', color: COL[n] }); });
      calc.textContent = 'Positions are qualitative: biological = nature + determinism; behavioural = nurture + determinism; humanistic = free will';
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'learning rate k', 0.05, 0.9, 0.05, k, v => { k = Math.round(v * 100) / 100; kit.setFrames(build(), true); }, v => `${v}`);
    return { frames: build(), render };
  });
})();
