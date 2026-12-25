/* VisualCS simulation — test automation: the four test activities, model-driven test design across two abstraction levels, controllability and observability, a test case assembled from prefix to oracle, a theory's data-point grid filtered by assumptions (slider: animals), and TDD cycles under continuous integration (slider: cycles) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('test-automation-tdd', function (kit) {
    const plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Test automation and TDD');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    const ANIMALS = ['ant', 'bat', 'cat', 'dog', 'elk'], SETS = [['ant', 'bat'], ['bat', 'cat', 'dog', 'elk'], ['Snap', 'Crackle', 'Pop']];
    const PARTS = [['Prefix', 'setUp: list = new list', BLUE], ['Test values', 'list.add("dog"); list.add("cat")', PURPLE], ['Call', 'obj = min(list)', SLATE], ['Expected', '"cat"', AMBER], ['Oracle', 'assertTrue(obj.equals("cat"))', GREEN], ['Postfix', 'tearDown: list = null', BLUE]];
    let nA = 3, cycles = 4;
    const box = (ctx, x, y, w, h, c, t, s, th, a = 0.12) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, a); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h); ctx.restore(); plot.label(ctx, t, x + w / 2, y + (s ? h / 2 - 2 : h / 2 + 5), { size: 13, weight: 800, align: 'center', color: th.text }); if (s) plot.label(ctx, s, x + w / 2, y + h / 2 + 16, { size: 11, align: 'center', color: th.muted }); };
    function build() {
      const f = [];
      f.push({ s: 0, kind: 'acts', t: 'Four activities: design (criteria or human), automation, execution, evaluation; one designer can support many others', x: 'Using the same people for all four wastes skills.' });
      f.push({ s: 1, kind: 'mdtd', t: 'MDTD: artifact → model → test requirements at the design level; values → scripts → pass/fail at the implementation level', x: 'Raising the abstraction level makes test design much easier.' });
      f.push({ s: 2, kind: 'cobs', t: 'Testability = controllability (can we feed inputs?) × observability (can we see results?)', x: 'Hardware, databases and remote files lower observability.' });
      PARTS.forEach((p, k) => f.push({ s: 3, kind: 'parts', upto: k, t: `Test case part ${k + 1}: ${p[0]} — ${p[1]}`, x: 'Fixtures hold the shared prefix and postfix.' }));
      const A = ANIMALS.slice(0, nA); let runs = 0; SETS.forEach(s => A.forEach(a => { if (s.includes(a)) runs++; }));
      f.push({ s: 4, kind: 'theory', A, runs, t: `Theory “remove then add leaves the set unchanged”: ${SETS.length} sets × ${A.length} animals = ${SETS.length * A.length} combinations; assumptions hold for ${runs}`, x: 'assume (set contains x) → act (remove, add) → assert (equal).' });
      for (let c = 1; c <= cycles; c++) f.push({ s: 5, kind: 'tdd', c, t: c < cycles ? `TDD cycle ${c}: red → green → refactor; ${c} unit test${c > 1 ? 's' : ''} pass, acceptance test still failing` : `TDD cycle ${c}: acceptance test for the user story now passes; CI reruns all ${c + 1} tests on every check-in`, x: 'The harness, not a document, defines correctness.', end: c === cycles });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'acts') {
        [['Test design', 'criteria-based · human-based', PURPLE, 1], ['Automation', 'write scripts', BLUE, 2], ['Execution', 'run and record', SLATE, 3], ['Evaluation', 'judge and report', GREEN, 2]].forEach(([n, s, c, k], j) => { box(ctx, 40 + j * 240, 60, 210, 90, c, n, s, th); for (let p = 0; p < k; p++) plot.circle(ctx, 145 + j * 240 + (p - (k - 1) / 2) * 40, 210, 14, c, { fill: VCS.rgba(c, 0.4) }); });
        plot.label(ctx, 'people per activity in a mature team', 500, 260, { size: 13, align: 'center', color: th.muted });
        plot.label(ctx, '+ test management · maintenance · documentation (“why” for every test)', 500, 320, { size: 13, align: 'center', color: th.muted });
        head.innerHTML = '<span class="ht-pill">ACTIVITIES</span><span class="ht-pill b">4</span><span class="ht-pill g">right people</span>';
      } else if (fr.kind === 'mdtd') {
        ctx.save(); ctx.fillStyle = VCS.rgba(PURPLE, 0.06); ctx.fillRect(20, 30, 960, 150); ctx.fillStyle = VCS.rgba(GREEN, 0.06); ctx.fillRect(20, 220, 960, 170); ctx.restore();
        plot.label(ctx, 'DESIGN ABSTRACTION LEVEL', 30, 50, { size: 11, weight: 800, color: PURPLE }); plot.label(ctx, 'IMPLEMENTATION ABSTRACTION LEVEL', 30, 240, { size: 11, weight: 800, color: GREEN });
        box(ctx, 60, 270, 170, 60, BLUE, 'Software artifact', '', th); box(ctx, 260, 80, 170, 60, PURPLE, 'Model / structure', '', th); box(ctx, 470, 80, 170, 60, PURPLE, 'Test requirements', '', th); box(ctx, 680, 80, 200, 60, PURPLE, 'Refined specs', '', th);
        box(ctx, 720, 270, 160, 60, GREEN, 'Input values', '', th); box(ctx, 520, 270, 160, 60, GREEN, 'Test cases', '', th); box(ctx, 320, 300, 160, 60, GREEN, 'Scripts → results', '', th);
        plot.arrow(ctx, 160, 268, 300, 142, th.muted, { w: 2 }); plot.arrow(ctx, 432, 110, 466, 110, th.muted, { w: 2 }); plot.arrow(ctx, 642, 110, 676, 110, th.muted, { w: 2 }); plot.arrow(ctx, 790, 142, 800, 266, th.muted, { w: 2 }); plot.arrow(ctx, 718, 300, 684, 300, th.muted, { w: 2 }); plot.arrow(ctx, 518, 310, 484, 325, th.muted, { w: 2 });
        head.innerHTML = '<span class="ht-pill">MDTD</span><span class="ht-pill b">2 levels</span><span class="ht-pill g">abstraction</span>';
      } else if (fr.kind === 'cobs') {
        const pts = [['Pure function', 0.95, 0.95], ['Web API', 0.8, 0.7], ['GUI app', 0.5, 0.6], ['Database layer', 0.6, 0.35], ['Embedded device', 0.3, 0.2]];
        const x0 = 150, y0 = 370, W = 700, Hh = 300;
        plot.line(ctx, [[x0, y0], [x0 + W, y0]], th.axis, 2); plot.line(ctx, [[x0, y0], [x0, y0 - Hh]], th.axis, 2);
        plot.label(ctx, 'controllability →', x0 + W / 2, y0 + 28, { size: 12, align: 'center', color: th.muted }); plot.label(ctx, 'observability ↑', x0 - 10, y0 - Hh - 10, { size: 12, color: th.muted });
        pts.forEach(([n, c, o], k) => { const x = x0 + c * W, y = y0 - o * Hh; plot.circle(ctx, x, y, 10, [GREEN, BLUE, AMBER, PURPLE, RED][k], { fill: [GREEN, BLUE, AMBER, PURPLE, RED][k] }); plot.label(ctx, n, x + 16, y + 5, { size: 13, color: th.text }); });
        head.innerHTML = '<span class="ht-pill">TESTABILITY</span><span class="ht-pill b">control</span><span class="ht-pill g">observe</span>';
      } else if (fr.kind === 'parts') {
        PARTS.forEach(([n, s, c], k) => { const y = 30 + k * 62, on = k <= fr.upto; ctx.save(); ctx.fillStyle = VCS.rgba(c, on ? 0.25 : 0.04); ctx.strokeStyle = on ? c : SLATE; ctx.lineWidth = 2; ctx.fillRect(120, y, 760, 52); ctx.strokeRect(120, y, 760, 52); ctx.restore(); plot.label(ctx, n, 140, y + 32, { size: 14, weight: 800, color: on ? th.text : th.muted }); plot.label(ctx, s, 330, y + 32, { size: 13, color: on ? th.text : th.muted }); });
        head.innerHTML = `<span class="ht-pill">TEST CASE</span><span class="ht-pill b">${PARTS[fr.upto][0]}</span><span class="ht-pill g">${fr.upto + 1}/${PARTS.length}</span>`;
      } else if (fr.kind === 'theory') {
        const cw = 140, x0 = 260;
        fr.A.forEach((a, c) => plot.label(ctx, a, x0 + c * cw + cw / 2, 50, { size: 14, weight: 800, align: 'center', color: th.text }));
        SETS.forEach((s, r) => { plot.label(ctx, '{' + s.join(', ') + '}', x0 - 12, 100 + r * 100, { size: 12, align: 'right', color: th.text }); fr.A.forEach((a, c) => { const ok = s.includes(a); ctx.save(); ctx.fillStyle = VCS.rgba(ok ? GREEN : SLATE, ok ? 0.45 : 0.1); ctx.fillRect(x0 + c * cw + 8, 66 + r * 100, cw - 16, 70); ctx.restore(); plot.label(ctx, ok ? 'runs ✓' : 'skipped', x0 + c * cw + cw / 2, 106 + r * 100, { size: 13, weight: 800, align: 'center', color: ok ? GREEN : th.muted }); }); });
        plot.label(ctx, `${fr.runs} of ${SETS.length * fr.A.length} combinations satisfy assumeTrue(set.contains(x))`, 500, 395, { size: 15, weight: 800, align: 'center', color: th.text });
        head.innerHTML = `<span class="ht-pill">THEORY</span><span class="ht-pill b">${SETS.length}×${fr.A.length}</span><span class="ht-pill g">${fr.runs} run</span>`;
      } else if (fr.kind === 'tdd') {
        ['Red', 'Green', 'Refactor'].forEach((n, k) => { const a = -Math.PI / 2 + k * 2 * Math.PI / 3, x = 250 + Math.cos(a) * 110, y = 210 + Math.sin(a) * 110; plot.circle(ctx, x, y, 48, [RED, GREEN, BLUE][k], { fill: VCS.rgba([RED, GREEN, BLUE][k], 0.25), lw: 3 }); plot.label(ctx, n, x, y + 5, { size: 14, weight: 800, align: 'center', color: th.text }); });
        for (let k = 0; k < cycles; k++) { const on = k < fr.c; ctx.save(); ctx.fillStyle = VCS.rgba(on ? GREEN : SLATE, on ? 0.55 : 0.12); ctx.fillRect(520 + k * 70, 120, 56, 56); ctx.restore(); plot.label(ctx, 'T' + (k + 1), 548 + k * 70, 154, { size: 13, weight: 800, align: 'center', color: th.text }); }
        const done = fr.c === cycles; box(ctx, 520, 230, 380, 70, done ? GREEN : RED, 'Acceptance test (user story)', done ? 'passing' : 'failing', th, 0.25);
        plot.label(ctx, `CI: rebuild + rerun all tests on every check-in → ${done ? 'green build' : 'work in progress'}`, 710, 350, { size: 13, align: 'center', color: done ? GREEN : th.muted });
        head.innerHTML = `<span class="ht-pill">TDD</span><span class="ht-pill b">cycle ${fr.c}</span><span class="ht-pill g">${done ? 'story done' : 'in progress'}</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'animal data points', 2, 5, 1, nA, v => { nA = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    kit.slider(ctrl, 'TDD cycles', 1, 6, 1, cycles, v => { cycles = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
