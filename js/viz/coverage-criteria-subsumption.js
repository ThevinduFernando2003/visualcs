/* VisualCS simulation — coverage criteria: the four structures, flavour and colour test requirements, a test set scored for coverage level (sliders: flavours tasted, flavour skipped), all 64 flavour sets enumerated to prove that flavour coverage subsumes colour coverage, generators vs recognisers, and an infeasible requirement, from VCS.qe */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('coverage-criteria-subsumption', function (kit) {
    const Q = VCS.qe, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Coverage criteria and subsumption');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    const CC = { Yellow: '#eab308', Green: '#22c55e', Orange: '#f97316', White: '#cbd5e1' };
    let k = 4, skip = 2;
    const box = (ctx, x, y, w, h, c, t, s, th, a = 0.12) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, a); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h); ctx.restore(); plot.label(ctx, t, x + w / 2, y + (s ? h / 2 - 2 : h / 2 + 5), { size: 13, weight: 800, align: 'center', color: th.text }); if (s) plot.label(ctx, s, x + w / 2, y + h / 2 + 16, { size: 11, align: 'center', color: th.muted }); };
    function build() {
      const f = [], F = Q.FLAVOURS, cols = Q.colours();
      f.push({ s: 0, kind: 'struct', t: 'All criteria apply to four structures: input domains, graphs, logic expressions, syntax', x: 'They can be extracted from source, specifications, designs and use cases.' });
      f.push({ s: 0, kind: 'tr', t: 'Flavour criterion: 6 test requirements (taste each flavour); colour criterion: 4 (taste each colour)', x: 'Yellow could be Lemon or Apricot: a controllability problem.' });
      const T = (skip < F.length ? F.filter((_, j) => j !== skip) : F.slice()).slice(0, k);
      const cf = Q.coverage(T, F), cc = Q.coverage(T, cols, x => Q.COLOUR[x]);
      f.push({ s: 2, kind: 'score', T, cf, cc, t: `Test set {${T.join(', ')}}: flavour ${cf.met.length}/6 = ${cf.level}, colour ${cc.met.length}/4 = ${cc.level}`, x: cf.satisfied ? 'Flavour criterion satisfied.' : cc.satisfied ? 'Colour satisfied but flavour not: colour does not subsume flavour.' : 'Neither satisfied.' });
      const rows = []; let flav = 0, col = 0, viol = 0;
      for (let m = 0; m < 64; m++) { const S = F.filter((_, j) => m >> j & 1), a = Q.coverage(S, F).satisfied, b = Q.coverage(S, cols, x => Q.COLOUR[x]).satisfied; rows.push([a, b]); if (a) flav++; if (b) col++; if (a && !b) viol++; }
      f.push({ s: 5, kind: 'enum', rows, flav, col, viol, t: `All 64 flavour sets: ${flav} satisfy flavour, ${col} satisfy colour, ${viol} satisfy flavour without colour → flavour subsumes colour`, x: 'A proof must hold for every test set; one counterexample disproves.' });
      f.push({ s: 4, kind: 'gen', t: 'Generator: creates values that satisfy a criterion (hard). Recogniser: measures given tests (far more often possible)', x: 'Both are undecidable in general; coverage tools are recognisers.' });
      f.push({ s: 3, kind: 'infeasible', t: 'Infeasible requirement: the branch “x > 10” inside “if (x < 5)” can never be taken', x: 'Deciding infeasibility is undecidable, so 100 % coverage is often impossible.' });
      f.sort((a, b) => a.s - b.s); f[f.length - 1].end = true;
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'struct') {
        [['Input domains', 'A ∈ {0, 1, >1}', PURPLE], ['Graphs', 'CFG, FSM, use cases', AMBER], ['Logic expressions', '(¬X ∨ ¬Y) ∧ A ∧ B', GREEN], ['Syntax', 'grammars, mutants', RED]].forEach(([n, s, c], j) => box(ctx, 40 + j * 240, 160, 210, 100, c, n, s, th));
        box(ctx, 350, 30, 300, 70, BLUE, 'Software artifacts', 'source · specs · design · use cases', th);
        for (let j = 0; j < 4; j++) plot.arrow(ctx, 500, 102, 145 + j * 240, 156, th.muted, { w: 1.5 });
        box(ctx, 300, 320, 400, 70, BLUE, 'Test requirements', 'criterion applied to a structure', th, 0.08);
        head.innerHTML = '<span class="ht-pill">STRUCTURES</span><span class="ht-pill b">4</span><span class="ht-pill g">many criteria</span>';
      } else if (fr.kind === 'tr' || fr.kind === 'score') {
        const T = fr.T || [];
        Q.FLAVOURS.forEach((fl, j) => { const x = 90 + j * 140, on = T.includes(fl); plot.circle(ctx, x + 40, 110, 34, CC[Q.COLOUR[fl]], { fill: VCS.rgba(CC[Q.COLOUR[fl]], fr.kind === 'score' ? (on ? 0.9 : 0.15) : 0.7), lw: on ? 4 : 1.5 }); plot.label(ctx, fl, x + 40, 172, { size: 12, weight: on ? 800 : 400, align: 'center', color: th.text }); plot.label(ctx, Q.COLOUR[fl], x + 40, 190, { size: 11, align: 'center', color: th.muted }); });
        if (fr.kind === 'score') {
          [['Flavour', fr.cf, 6], ['Colour', fr.cc, 4]].forEach(([n, c, tot], j) => { const y = 250 + j * 70, w = c.level * 600; ctx.save(); ctx.fillStyle = VCS.rgba(SLATE, 0.15); ctx.fillRect(250, y, 600, 40); ctx.fillStyle = VCS.rgba(c.satisfied ? GREEN : AMBER, 0.6); ctx.fillRect(250, y, w, 40); ctx.restore(); plot.label(ctx, `${n} ${c.met.length}/${tot}`, 235, y + 26, { size: 14, weight: 800, align: 'right', color: th.text }); plot.label(ctx, `${Math.round(c.level * 1000) / 10} %`, 260 + w, y + 26, { size: 13, weight: 800, color: th.text }); });
          head.innerHTML = `<span class="ht-pill">COVERAGE</span><span class="ht-pill b">flavour ${fr.cf.level}</span><span class="ht-pill g">colour ${fr.cc.level}</span>`;
        } else head.innerHTML = '<span class="ht-pill">TEST REQUIREMENTS</span><span class="ht-pill b">6 flavours</span><span class="ht-pill g">4 colours</span>';
      } else if (fr.kind === 'infeasible') {
        ['if (x < 5) {', '    if (x > 10) {', '        alarm();   // infeasible', '    }', '}'].forEach((ln, j) => plot.label(ctx, ln, 120, 90 + j * 34, { size: 16, color: j === 2 ? RED : th.text }));
        box(ctx, 560, 80, 360, 140, RED, 'Infeasible TR', 'no input satisfies x < 5 ∧ x > 10', th);
        plot.label(ctx, 'detecting infeasibility is undecidable in general', 740, 270, { size: 13, align: 'center', color: th.muted });
        plot.label(ctx, '→ document it; coverage = met / feasible', 740, 300, { size: 13, align: 'center', color: th.muted });
        head.innerHTML = '<span class="ht-pill">INFEASIBLE</span><span class="ht-pill b">dead code</span><span class="ht-pill g">&lt; 100 %</span>';
      } else if (fr.kind === 'gen') {
        box(ctx, 60, 80, 380, 200, PURPLE, 'Generator', 'criterion → test values (very hard)', th);
        box(ctx, 560, 80, 380, 200, GREEN, 'Recogniser', 'tests + criterion → covered? (common)', th);
        plot.label(ctx, 'research tools, search-based and symbolic generation', 250, 320, { size: 12, align: 'center', color: th.muted }); plot.label(ctx, 'coverage reports in every IDE and CI', 750, 320, { size: 12, align: 'center', color: th.muted });
        head.innerHTML = '<span class="ht-pill">USING CRITERIA</span><span class="ht-pill b">generate</span><span class="ht-pill g">recognise</span>';
      } else if (fr.kind === 'enum') {
        fr.rows.forEach(([a, b], m) => { const x = 60 + (m % 16) * 56, y = 40 + Math.floor(m / 16) * 64, c = a ? GREEN : b ? BLUE : SLATE; ctx.save(); ctx.fillStyle = VCS.rgba(c, a || b ? 0.55 : 0.12); ctx.fillRect(x, y, 48, 52); ctx.restore(); });
        plot.label(ctx, `■ green: flavour (and therefore colour) satisfied · ${fr.flav}`, 60, 330, { size: 13, color: GREEN });
        plot.label(ctx, `■ blue: colour only · ${fr.col - fr.flav}`, 60, 355, { size: 13, color: BLUE });
        plot.label(ctx, `flavour without colour: ${fr.viol} → flavour ⊒ colour; colour ⋣ flavour`, 60, 385, { size: 14, weight: 800, color: th.text });
        head.innerHTML = `<span class="ht-pill">SUBSUMPTION</span><span class="ht-pill b">64 sets</span><span class="ht-pill g">${fr.viol} violations</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'flavours tasted', 1, 6, 1, k, v => { k = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    kit.slider(ctrl, 'flavour skipped', 0, 6, 1, skip, v => { skip = Math.round(v); kit.setFrames(build(), true); }, v => Math.round(v) < 6 ? Q.FLAVOURS[Math.round(v)] : 'none');
    return { frames: build(), render };
  });
})();
