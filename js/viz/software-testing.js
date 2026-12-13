/* VisualCS simulation — software testing: the function and its control-flow graph, partitions and boundaries on number lines, a suite running test by test with the executed path lit up, coverage per suite, the mutation matrix and the V-model levels (all animated) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('software-testing', function (kit) {
    const T = VCS.stest, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'A fare function tested with partitions, boundaries, coverage and mutation testing');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    const POS = { D2: [680, 26], R2: [972, 26], S3: [680, 74], D4: [680, 122], S4: [890, 122], D5: [680, 172], S5: [570, 226], D6: [790, 222], S6: [910, 272], D7: [680, 316], S7: [890, 316], R8: [680, 366], END: [972, 366] };
    const STMT = { D2: 2, R2: '2b', S3: 3, D4: 4, S4: '4b', D5: 5, S5: '5b', D6: 6, S6: '6b', D7: 7, S7: '7b', R8: 8 };
    let suite = 'Boundaries', E;
    function build() {
      E = T.evaluate(suite);
      return [
        { s: 0, ph: 'cfg', t: `fare() and its control-flow graph: V(G) = ${T.vg()}`, x: 'Each decision splits the flow. Cyclomatic complexity V(G) = E − N + 2 counts the independent paths a thorough test suite should exercise.' },
        { s: 1, ph: 'parts', t: 'Equivalence partitions and boundary values', x: 'Inputs in one partition should behave alike, so one test per partition suffices — except at the edges, where off-by-one bugs live. Dots show the inputs the chosen suite uses.' },
        { s: 2, ph: 'run', t: `Running “${suite}” (${E.rows.length} test${E.rows.length > 1 ? 's' : ''})`, x: 'Each test calls the instrumented function. The executed statements and branches light up on the graph; the expected value comes from the specification.' },
        { s: 3, ph: 'cov', t: 'Statement and branch coverage', x: 'Coverage is measured, not guessed. Branch coverage needs every decision to go both ways, so it is stronger than statement coverage.' },
        { s: 4, ph: 'mut', t: `Mutation testing: score ${Math.round(E.score * 100)}%`, x: 'Each mutant is the function with one small fault. A test kills it if the output changes. M4 is equivalent — no test can ever kill it.' },
        { s: 5, ph: 'levels', t: 'Testing levels', x: 'Unit and component tests are written by developers; system and release testing by a test team; acceptance testing by the customer, who decides whether to accept the system.', end: true }
      ];
    }
    function cfg(ctx, lit = new Set(), br = new Set()) {
      const th = plot.theme();
      T.CFG.edges.forEach(([a, b, l]) => {
        const [x1, y1] = POS[a], [x2, y2] = POS[b], on = l ? br.has(a.slice(1) + l) : lit.has(STMT[a]) && (b === 'END' ? true : lit.has(STMT[b]));
        const [lx, ly] = plot.arrow(ctx, x1, y1, x2, y2, on ? GREEN : VCS.rgba(th.text, 0.45), { r1: 15, r2: 17, w: on ? 2.6 : 1.2 });
        if (l) plot.label(ctx, l, lx + 7, ly - 3, { size: 10, weight: 800, color: l === 'T' ? GREEN : RED });
      });
      T.CFG.nodes.forEach(([id, txt]) => { const [x, y] = POS[id], on = lit.has(STMT[id]) || (id === 'END' && lit.size); const d = id[0] === 'D'; ctx.save(); ctx.beginPath(); ctx.arc(x, y, 15, 0, 7); ctx.fillStyle = th.surface; ctx.fill(); ctx.fillStyle = VCS.rgba(on ? GREEN : d ? AMBER : BLUE, on ? 0.35 : 0.12); ctx.fill(); ctx.strokeStyle = on ? GREEN : d ? AMBER : BLUE; ctx.lineWidth = 1.6; ctx.stroke(); ctx.restore(); plot.label(ctx, id, x, y + 4, { size: 9, weight: 800, align: 'center', mono: true }); });
    }
    function code(ctx, lit = new Set(), x0 = 20, y0 = 40) {
      const th = plot.theme();
      T.CODE.forEach((l, k) => { const on = lit.has(k + 1) || lit.has((k + 1) + 'b'); if (on) { ctx.fillStyle = VCS.rgba(GREEN, 0.18); ctx.fillRect(x0 - 4, y0 + k * 24 - 15, 520, 22); } plot.label(ctx, String(k + 1).padStart(2), x0, y0 + k * 24, { size: 11, mono: true, color: th.muted }); plot.label(ctx, l, x0 + 24, y0 + k * 24, { size: 12, mono: true, weight: on ? 800 : 500 }); });
    }
    function draw(i, fr, t) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), pc = x => Math.round(x * 100) + '%';
      head.innerHTML = `<span class="ht-pill">${suite}: ${E.rows.length} tests</span><span class="ht-pill b">statements ${pc(E.stmt)}</span><span class="ht-pill b">branches ${pc(E.branch)}</span><span class="ht-pill ${E.score === 1 ? 'g' : 'r'}">mutation score ${pc(E.score)}</span>`;
      if (fr.ph === 'cfg') {
        code(ctx); const n = Math.ceil(t * T.CFG.nodes.length);
        const vis = new Set(T.CFG.nodes.slice(0, n).map(x => x[0]));
        const th2 = th; T.CFG.edges.forEach(([a, b, l]) => { if (vis.has(a) && vis.has(b)) { const [x1, y1] = POS[a], [x2, y2] = POS[b]; const [lx, ly] = plot.arrow(ctx, x1, y1, x2, y2, VCS.rgba(th2.text, 0.55), { r1: 15, r2: 17, w: 1.3 }); if (l) plot.label(ctx, l, lx + 7, ly - 3, { size: 10, weight: 800, color: l === 'T' ? GREEN : RED }); } });
        T.CFG.nodes.slice(0, n).forEach(([id, txt]) => { const [x, y] = POS[id]; ctx.save(); ctx.beginPath(); ctx.arc(x, y, 15, 0, 7); ctx.fillStyle = th.surface; ctx.fill(); ctx.fillStyle = VCS.rgba(id[0] === 'D' ? AMBER : BLUE, 0.15); ctx.fill(); ctx.strokeStyle = id[0] === 'D' ? AMBER : BLUE; ctx.stroke(); ctx.restore(); plot.label(ctx, id, x, y + 4, { size: 9, weight: 800, align: 'center', mono: true }); });
        plot.label(ctx, `N = ${T.CFG.nodes.length}, E = ${T.CFG.edges.length}`, 20, 280, { size: 14, weight: 800 });
        plot.label(ctx, `V(G) = E − N + 2 = ${T.vg()}`, 20, 306, { size: 16, weight: 800, color: PURPLE });
        plot.label(ctx, 'decisions D2, D4, D5, D6, D7 → 5 + 1 = 6', 20, 330, { size: 12, color: th.muted });
        calc.textContent = 'amber circles are decisions (two exits), blue are statements; T/F label each decision outcome';
        return;
      }
      if (fr.ph === 'parts') {
        const lines = [['age', -20, 140, T.PARTS.age, [[-20, -0.5], [-0.5, 11.5], [11.5, 120.5], [120.5, 140]], 0], ['km', -5, 35, T.PARTS.km, [[-5, 0.5], [0.5, 5.5], [5.5, 35]], 1]];
        lines.forEach(([nm, lo, hi, parts, spans, idx], j) => {
          const y = 90 + j * 170, X = v => 60 + (v - lo) / (hi - lo) * 880;
          plot.label(ctx, nm, 20, y + 6, { size: 15, weight: 800 });
          spans.forEach(([a, b], k) => { const bad = parts[k][0] === 'invalid'; ctx.fillStyle = VCS.rgba(bad ? RED : [GREEN, BLUE, PURPLE][k % 3], 0.18); ctx.fillRect(X(a), y - 18, X(b) - X(a), 36); plot.label(ctx, `${parts[k][0]} ${parts[k][1]}`, (X(a) + X(b)) / 2, y - 26, { size: 11, weight: 800, align: 'center', color: bad ? RED : th.text }); });
          plot.line(ctx, [[X(lo), y], [X(hi), y]], th.text, 1.5);
          const vals = [...new Set(E.rows.map(r => r.in[idx]))].sort((a, b) => a - b), n = Math.ceil(t * vals.length);
          vals.slice(0, n).forEach((v, k) => { const x = X(Math.max(lo, Math.min(hi, v))); ctx.save(); ctx.fillStyle = AMBER; ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.fill(); ctx.restore(); plot.label(ctx, String(v), x, y + 34 + (k % 2) * 16, { size: 11, mono: true, weight: 800, align: 'center', color: AMBER }); });
        });
        calc.textContent = 'boundary values for a range [a, b]: a−1, a, b, b+1 — e.g. ages −1, 0, 11, 12, 120, 121 and distances 0, 1, 5, 6';
        return;
      }
      if (fr.ph === 'run') {
        const k = Math.min(E.rows.length - 1, Math.floor(t * E.rows.length)), r = E.rows[k];
        code(ctx, new Set(r.lines), 20, 36); cfg(ctx, new Set(r.lines), new Set(r.br));
        const y0 = 270; plot.label(ctx, 'input → output', 20, y0, { size: 12, weight: 800, color: th.muted });
        E.rows.slice(Math.max(0, k - 4), k + 1).forEach((q, j, arr) => plot.label(ctx, `fare(${q.in.join(', ')}) = ${q.out}`, 20, y0 + 22 + j * 20, { size: 12, mono: true, weight: j === arr.length - 1 ? 800 : 500, color: j === arr.length - 1 ? GREEN : th.text }));
        calc.textContent = `test ${k + 1}/${E.rows.length}: branches ${r.br.join(' ')}`;
        return;
      }
      if (fr.ph === 'cov') {
        const ev = Object.keys(T.SUITES).map(n => T.evaluate(n));
        ev.forEach((e, j) => {
          const y = 40 + j * 115; plot.label(ctx, `${e.name} (${e.rows.length} tests)`, 30, y, { size: 14, weight: 800, color: e.name === suite ? PURPLE : th.text });
          [['statement', e.stmt, BLUE], ['branch', e.branch, GREEN]].forEach(([nm, v, col], q) => { const yy = y + 14 + q * 30; plot.label(ctx, nm, 30, yy + 15, { size: 12 }); ctx.strokeStyle = th.axis; ctx.strokeRect(120, yy, 600, 22); ctx.fillStyle = VCS.rgba(col, 0.6); ctx.fillRect(120, yy, 600 * v * Math.min(1, t * 1.3), 22); plot.label(ctx, pc(v), 730, yy + 16, { size: 13, weight: 800, mono: true }); });
          if (e.missed.length) plot.label(ctx, `missed branch outcomes: ${e.missed.join(' ')}`, 790, y + 45, { size: 11, weight: 800, color: RED });
        });
        calc.textContent = 'the happy path never takes a decision’s other side; partitions miss only the cap (7T); boundaries take every outcome';
        return;
      }
      if (fr.ph === 'mut') {
        const ev = Object.keys(T.SUITES).map(n => T.evaluate(n)), x0 = 400, cw = 170;
        ev.forEach((e, j) => plot.label(ctx, e.name, x0 + j * cw + cw / 2, 26, { size: 13, weight: 800, align: 'center', color: e.name === suite ? PURPLE : th.text }));
        const n = Math.ceil(t * T.MUTANTS.length);
        T.MUTANTS.slice(0, n).forEach((m, k) => {
          const y = 44 + k * 38; plot.label(ctx, `${m.id} (line ${m.line})`, 20, y + 24, { size: 12, weight: 800, mono: true, color: m.equivalent ? GREY : th.text }); plot.label(ctx, m.desc + (m.equivalent ? '  [equivalent]' : ''), 140, y + 24, { size: 12, color: m.equivalent ? GREY : th.text });
          ev.forEach((e, j) => { const km = e.killed[k], x = x0 + j * cw; ctx.fillStyle = VCS.rgba(km.by >= 0 ? GREEN : m.equivalent ? GREY : RED, 0.18); ctx.fillRect(x + 4, y + 6, cw - 8, 30); plot.label(ctx, km.by >= 0 ? `killed by test ${km.by + 1}` : m.equivalent ? 'cannot be killed' : 'survived', x + cw / 2, y + 26, { size: 11, weight: 800, align: 'center', color: km.by >= 0 ? GREEN : m.equivalent ? GREY : RED }); });
        });
        plot.label(ctx, `scores: ${ev.map(e => `${e.name} ${pc(e.score)}`).join(' · ')}  (killed ÷ non-equivalent)`, 20, 392, { size: 12, weight: 800 });
        calc.textContent = 'M1 (km > 6) survives unless some test uses exactly 6 km; M2 and M8 need ages 12 and 121 — only boundary tests catch off-by-one faults';
        return;
      }
      const lv = [['Acceptance (UAT)', 'customer decides', AMBER, 1], ['System / release', 'test team, whole system', PURPLE, 2], ['Component', 'interfaces between units', BLUE, 3], ['Unit', 'developers, automated, fast', GREEN, 4]];
      lv.forEach(([nm, who, col, w], k) => { if (t * 4 < k) return; const y = 30 + k * 85, half = 60 + w * 85; ctx.fillStyle = VCS.rgba(col, 0.25); ctx.beginPath(); ctx.moveTo(330 - half, y + 75); ctx.lineTo(330 + half, y + 75); ctx.lineTo(330 + half - 42, y); ctx.lineTo(330 - half + 42, y); ctx.closePath(); ctx.fill(); plot.label(ctx, nm, 330, y + 36, { size: 14, weight: 800, align: 'center' }); plot.label(ctx, who, 330, y + 56, { size: 11, align: 'center', color: th.muted }); });
      plot.label(ctx, 'more tests, faster, cheaper ↓', 720, 330, { size: 13, weight: 800, color: GREEN });
      plot.label(ctx, 'fewer tests, slower, closer to real use ↑', 720, 60, { size: 13, weight: 800, color: AMBER });
      plot.label(ctx, 'verification: against the spec', 720, 170, { size: 12, color: th.muted }); plot.label(ctx, 'validation: against real needs (UAT)', 720, 192, { size: 12, color: th.muted });
      calc.textContent = 'the testing pyramid: many unit tests at the base, few slow end-to-end and acceptance tests at the top';
    }
    function render(i, fr, o) { plot.animate(C, o && o.animate, fr.ph === 'run' ? 1700 : 1300, tt => draw(i, fr, tt)); }
    Object.keys(T.SUITES).forEach(n => { const b = kit.h('button', { class: 'btn btn-sm', type: 'button' }, n); b.addEventListener('click', () => { suite = n; kit.setFrames(build(), true); }); ctrl.appendChild(b); });
    return { frames: build(), render };
  });
})();
