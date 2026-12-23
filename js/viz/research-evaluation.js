/* VisualCS simulation — evaluation in research: the nine systematic steps, effort vs accuracy of modelling, simulation and measurement, factorial and two-phase run counts, confidence intervals of two algorithms' repeated runs, and a confusion matrix with precision and recall driven by a threshold slider (all from VCS.reseval) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('research-evaluation', function (kit) {
    const E = VCS.reseval, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Plan, repeat, compare');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#475569';
    let th = 0.5;
    const A = E.ci(E.RUNS_A), B = E.ci(E.RUNS_B);
    function build() {
      const c = E.confusion(th), f = [];
      E.STEPS.forEach((s, k) => f.push({ s: 1, ph: 'steps', k, t: `Step ${k + 1}: ${s[0]}`, x: s[1] + '.' }));
      f.push({ s: 2, ph: 'tech', t: 'Choose a technique: effort vs accuracy', x: 'Analytical modelling is quick but less accurate; simulation is medium on both; measurement costs most and is most accurate. Choose by time, resources and the accuracy you need.' });
      f.push({ s: 3, ph: 'fact', t: `Full factorial: 3 × 4 × 2 × 2 × 5 reps = ${E.runs(E.FACTORS.map(x => x[1]), 5)} runs`, x: 'Every combination of factor levels, replicated. With many factors, screen first: 2ᵏ runs at two levels, then study the important few at more levels.' });
      f.push({ s: 4, ph: 'ci', t: `Repeated runs: A ${A.m.toFixed(2)} s vs B ${B.m.toFixed(2)} s — intervals overlap`, x: 'Five runs each; 95% intervals m ± t·s/√n. Heavy overlap means no evidence that either is faster: report the variability, not just the means.' });
      f.push({ s: 5, ph: 'cm', t: `Threshold ${th.toFixed(2)}: precision ${c.precision.toFixed(2)}, recall ${c.recall.toFixed(2)}, F1 ${c.f1.toFixed(2)}`, x: 'Predictions above the threshold are positive. Raising it removes false positives (precision up) but misses true positives (recall down). Move the slider.', end: true });
      return f;
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, T = plot.theme(), c = E.confusion(th);
      head.innerHTML = `<span class="ht-pill">9 steps</span><span class="ht-pill b">threshold ${th.toFixed(2)}</span><span class="ht-pill g">F1 ${c.f1.toFixed(2)}</span>`;
      if (fr.ph === 'steps') {
        E.STEPS.forEach(([n], k) => { const y = 16 + k * 41, on = k === fr.k; ctx.save(); ctx.fillStyle = VCS.rgba(k < 5 ? BLUE : k < 7 ? PURPLE : GREEN, on ? 0.9 : k < fr.k ? 0.35 : 0.1); ctx.fillRect(60 + k * 22, y, 380, 34); ctx.restore(); plot.label(ctx, `${k + 1}. ${n}`, 74 + k * 22, y + 22, { size: 13, weight: 800, color: on || k < fr.k ? '#fff' : T.muted }); });
        { let ln = '', y = 180; E.STEPS[fr.k][1].split(' ').forEach(w => { if ((ln + w).length > 34) { plot.label(ctx, ln, 650, y, { size: 14, weight: 700, color: BLUE }); ln = ''; y += 22; } ln += w + ' '; }); plot.label(ctx, ln, 650, y, { size: 14, weight: 700, color: BLUE }); }
        calc.textContent = `${fr.k + 1}/9 · ${E.STEPS[fr.k][0]}`; return;
      }
      if (fr.ph === 'tech') {
        const X = v => 160 + v * 220, Y = v => 350 - v * 95;
        plot.line(ctx, [[160, 350], [880, 350]], T.axis, 1.5); plot.line(ctx, [[160, 350], [160, 40]], T.axis, 1.5);
        plot.label(ctx, 'effort →', 880, 372, { size: 12, align: 'right', color: T.muted }); plot.label(ctx, 'accuracy ↑', 170, 36, { size: 12, color: T.muted });
        E.TECH.forEach(([n, ef, ac, x, y], k) => { const col = [AMBER, PURPLE, GREEN][k]; plot.point(ctx, X(x), Y(y), 'circle', col, 14); plot.label(ctx, n, X(x) + 22, Y(y) - 4, { size: 14, weight: 800, color: col }); plot.label(ctx, `${ef} · ${ac}`, X(x) + 22, Y(y) + 14, { size: 11.5, color: T.muted }); });
        calc.textContent = `accuracy need 2, effort budget 3 → ${E.technique(2, 3)}`; return;
      }
      if (fr.ph === 'fact') {
        const lv = E.FACTORS.map(x => x[1]); let prod = 1;
        E.FACTORS.forEach(([n, l], k) => { prod *= l; const x = 60 + k * 170; ctx.save(); ctx.fillStyle = VCS.rgba(BLUE, 0.8); ctx.fillRect(x, 50, 150, 70); ctx.restore(); plot.label(ctx, n, x + 75, 80, { size: 13, weight: 800, align: 'center', color: '#fff' }); plot.label(ctx, `${l} levels`, x + 75, 104, { size: 12, align: 'center', color: '#fff' }); plot.label(ctx, `= ${prod}`, x + 75, 145, { size: 13, weight: 800, align: 'center', color: BLUE }); });
        plot.label(ctx, `× 5 reps = ${E.runs(lv, 5)}`, 760, 90, { size: 18, weight: 800, color: RED });
        const tp = E.twoPhase(6, 2, 5); [['Full: 6 factors × 5 levels', tp.full, RED], ['Phase 1: 6 factors × 2 levels', tp.p1, AMBER], ['Phase 2: 2 factors × 5 levels', tp.p2, GREEN]].forEach(([n, v, col], k) => { const y = 200 + k * 56, w = Math.max(6, Math.log10(v) / Math.log10(tp.full) * 560); ctx.save(); ctx.fillStyle = VCS.rgba(col, 0.8); ctx.fillRect(330, y, w, 38); ctx.restore(); plot.label(ctx, n, 320, y + 24, { size: 12.5, align: 'right' }); plot.label(ctx, String(v), 340 + w, y + 24, { size: 13, weight: 800 }); });
        plot.label(ctx, '(log scale)', 900, 372, { size: 11, align: 'right', color: T.muted });
        calc.textContent = `two-phase ${tp.p1} + ${tp.p2} = ${tp.p1 + tp.p2} runs vs ${tp.full} for the full design`; return;
      }
      if (fr.ph === 'ci') {
        const X = v => 120 + (v - 11.2) / 1.6 * 760;
        [[E.RUNS_A, A, 'Algorithm A', BLUE, 120], [E.RUNS_B, B, 'Algorithm B', GREEN, 250]].forEach(([xs, s, n, col, y]) => { xs.forEach(v => plot.point(ctx, X(v), y - 30, 'circle', VCS.rgba(col, 0.5), 5)); ctx.save(); ctx.fillStyle = VCS.rgba(col, 0.2); ctx.fillRect(X(s.lo), y - 14, X(s.hi) - X(s.lo), 28); ctx.restore(); plot.line(ctx, [[X(s.lo), y], [X(s.hi), y]], col, 3); plot.point(ctx, X(s.m), y, 'circle', col, 9); plot.label(ctx, `${n}: ${s.m.toFixed(2)} ± ${s.h.toFixed(2)} s`, X(s.hi) + 14, y + 5, { size: 13, weight: 800, color: col }); });
        ctx.save(); ctx.fillStyle = VCS.rgba(RED, 0.12); ctx.fillRect(X(Math.max(A.lo, B.lo)), 70, X(Math.min(A.hi, B.hi)) - X(Math.max(A.lo, B.lo)), 220); ctx.restore();
        plot.line(ctx, [[120, 330], [880, 330]], T.axis, 1.5); [11.4, 11.8, 12.2, 12.6].forEach(v => plot.label(ctx, `${v} s`, X(v), 350, { size: 11, align: 'center', color: T.muted }));
        plot.label(ctx, 'overlap → no significant difference', 500, 385, { size: 14, weight: 800, align: 'center', color: RED });
        calc.textContent = `t(4) = 2.776 · A [${A.lo.toFixed(2)}, ${A.hi.toFixed(2)}] · B [${B.lo.toFixed(2)}, ${B.hi.toFixed(2)}]`; return;
      }
      const X = s => 150 + s * 450;
      plot.line(ctx, [[X(0), 200], [X(1), 200]], T.axis, 1.5);
      E.SCORES.forEach(([s, y], k) => { const pos = s >= th, col = y ? (pos ? GREEN : AMBER) : (pos ? RED : SLATE); plot.point(ctx, X(s), y ? 160 : 240, 'circle', col, 8); });
      plot.line(ctx, [[X(th), 120], [X(th), 280]], PURPLE, 2.5, [6, 4]); plot.label(ctx, `threshold ${th.toFixed(2)}`, X(th), 112, { size: 12, weight: 800, align: 'center', color: PURPLE });
      plot.label(ctx, 'actual positive', X(0) - 4, 164, { size: 11, align: 'right', color: T.muted }); plot.label(ctx, 'actual negative', X(0) - 4, 244, { size: 11, align: 'right', color: T.muted }); plot.label(ctx, 'score →', X(1), 222, { size: 11, align: 'right', color: T.muted });
      const cells = [['TP', c.tp, GREEN], ['FN', c.fn, AMBER], ['FP', c.fp, RED], ['TN', c.tn, SLATE]];
      cells.forEach(([n, v, col], k) => { const x = 660 + (k % 2) * 140, y = 60 + (k >> 1) * 100; ctx.save(); ctx.fillStyle = VCS.rgba(col, 0.8); ctx.fillRect(x, y, 130, 90); ctx.restore(); plot.label(ctx, n, x + 65, y + 36, { size: 15, weight: 800, align: 'center', color: '#fff' }); plot.label(ctx, String(v), x + 65, y + 68, { size: 22, weight: 800, align: 'center', color: '#fff' }); });
      plot.label(ctx, 'pred +', 725, 50, { size: 11, align: 'center', color: T.muted }); plot.label(ctx, 'pred −', 865, 50, { size: 11, align: 'center', color: T.muted });
      plot.label(ctx, `P ${c.precision.toFixed(2)} · R ${c.recall.toFixed(2)} · F1 ${c.f1.toFixed(2)} · acc ${c.acc.toFixed(2)}`, 795, 300, { size: 13, weight: 800, align: 'center' });
      calc.textContent = `precision = ${c.tp}/(${c.tp}+${c.fp}) = ${c.precision.toFixed(3)} · recall = ${c.tp}/(${c.tp}+${c.fn}) = ${c.recall.toFixed(3)}`;
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'decision threshold', 0.05, 0.95, 0.05, th, v => { th = Math.round(v * 100) / 100; kit.setFrames(build(), true); }, v => v.toFixed(2));
    return { frames: build(), render };
  });
})();
