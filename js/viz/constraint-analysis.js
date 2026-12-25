/* VisualCS simulation — constraint analysis of program Two and three broken variants (slider: variant): the source, the declaration table filling with enter, each lookup and type check in the body, the error list, the whole trace, and semantic errors in a sensor DSL, from VCS.cd */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('constraint-analysis', function (kit) {
    const D = VCS.cd, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Constraint analysis');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    let v = 0;
    const box = (ctx, x, y, w, h, c, t, s, th, a = 0.12) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, a); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h); ctx.restore(); plot.label(ctx, t, x + w / 2, y + (s ? h / 2 - 2 : h / 2 + 5), { size: 13, weight: 800, align: 'center', color: th.text }); if (s) plot.label(ctx, s, x + w / 2, y + h / 2 + 16, { size: 11, align: 'center', color: th.muted }); };
    const bad = s => /duplicate|not found|✗/.test(s);
    function source(p) { const L = [`program ${p.name} (${p.files.join(', ')});`]; p.vars.forEach(([n, t]) => L.push(`var ${n} ${t};`)); L.push('begin'); const st = p.body[0]; L.push(`  for ${st.v} = ${st.from} to ${st.to} do`); L.push(`    writeln(${st.body[0].arg});`); L.push('end.'); return L; }
    function build() {
      const p = D.PROGS[v], R = D.constrain(p), f = [], src = source(p);
      f.push({ s: 0, kind: 'src', src, t: `Variant: ${p.label}. The program parses — the grammar cannot tell whether names are declared or types fit.`, x: 'Declare-before-use and type rules are context-sensitive.' });
      const cut = R.steps.findIndex(s => s.startsWith('lookup') || s.startsWith('check'));
      const nDecl = cut < 0 ? R.steps.length - 1 : cut;
      for (let k = 1; k <= nDecl; k++) f.push({ s: 1, kind: 'trace', k, R, src, t: R.steps[k - 1], x: 'enter checks for a duplicate in the current scope first.' });
      for (let k = nDecl + 1; k < R.steps.length; k++) f.push({ s: 2, kind: 'trace', k, R, src, t: R.steps[k - 1], x: 'lookup finds the nearest visible declaration; a miss is “undeclared”.' });
      f.push({ s: 3, kind: 'errors', R, t: R.errors.length ? `Errors: ${R.errors.join('; ')}` : 'No errors: all names declared once, loop variable and bounds are integers', x: 'for v = e₁ to e₂ needs integer v, e₁ and e₂.' });
      f.push({ s: 4, kind: 'trace', k: R.steps.length, R, src, t: `Full trace: ${R.steps.length} steps, ${R.table.length} table entries, ${R.errors.length} error(s)`, x: 'The decorated tree (names → kinds, types, addresses) goes to code generation.' });
      f.push({ s: 5, kind: 'dsl', t: 'Sensor DSL: the same pass catches undeclared devices, duplicate ids, out-of-range parameters and type mismatches', x: 'Domain rules are constraints too.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'src') {
        fr.src.forEach((l, k) => plot.label(ctx, l, 80, 70 + k * 40, { size: 19, mono: true, color: th.text }));
        box(ctx, 620, 70, 300, 70, GREEN, 'Parser: OK', 'structure matches the CFG', th); box(ctx, 620, 170, 300, 70, AMBER, 'Constraint analysis: ?', 'names, scopes, types', th);
        head.innerHTML = `<span class="ht-pill">SOURCE</span><span class="ht-pill b">${D.PROGS[v].label}</span><span class="ht-pill g">parses</span>`;
      } else if (fr.kind === 'trace') {
        const shown = fr.R.steps.slice(0, fr.k);
        shown.forEach((s, k) => plot.label(ctx, `${k + 1}. ${s}`, 40, 40 + k * 34, { size: 15, mono: true, weight: k === fr.k - 1 ? 800 : 600, color: bad(s) ? RED : k === fr.k - 1 ? BLUE : th.text }));
        const entered = shown.filter(s => s.startsWith('enter') && !s.includes('duplicate')).length;
        const rows = [['name', 'kind', 'type']].concat(fr.R.table.slice(0, entered).map(e => [e.name, e.kind, e.type || '—']));
        plot.label(ctx, 'declaration table', 560, 40, { size: 13, weight: 800, color: th.muted });
        plot.table(ctx, 560, 54, rows, { colW: [110, 130, 120], rowH: 40, head: true, size: 15 });
        const errs = shown.filter(bad).length;
        plot.label(ctx, errs ? `${errs} error(s) so far` : 'no errors so far', 560, 380, { size: 18, weight: 800, color: errs ? RED : GREEN });
        head.innerHTML = `<span class="ht-pill">TRACE</span><span class="ht-pill b">step ${fr.k}/${fr.R.steps.length}</span><span class="ht-pill g">${entered} entries</span>`;
      } else if (fr.kind === 'errors') {
        D.PROGS.forEach((p, k) => { const R = D.constrain(p), y = 40 + k * 92, c = R.errors.length ? RED : GREEN; box(ctx, 60, y, 880, 76, c, '', '', th, k === v ? 0.22 : 0.07); plot.label(ctx, p.label, 80, y + 32, { size: 16, weight: 800, color: th.text }); plot.label(ctx, R.errors.length ? R.errors.join('; ') : 'no semantic errors', 80, y + 58, { size: 14, mono: true, color: R.errors.length ? RED : GREEN }); });
        head.innerHTML = `<span class="ht-pill">ERRORS</span><span class="ht-pill b">${fr.R.errors.length}</span><span class="ht-pill g">4 variants</span>`;
      } else if (fr.kind === 'dsl') {
        [['device thermo1 { sample_rate 0; }', 'sample_rate must be positive', 'range'], ['device t2 { report humidity; }', '“humidity” not a sensor of t2', 'undeclared'], ['device t1 {…}  device t1 {…}', 'device id t1 declared twice', 'duplicate'], ['if temp > "hot" then …', 'cannot compare number with string', 'type']].forEach(([c, e, k], j) => { const y = 40 + j * 92; box(ctx, 60, y, 420, 70, BLUE, c, '', th, 0.08); plot.arrow(ctx, 490, y + 35, 560, y + 35, th.muted, { w: 2 }); box(ctx, 570, y, 370, 70, RED, e, k, th, 0.1); });
        head.innerHTML = '<span class="ht-pill">DSL</span><span class="ht-pill b">domain constraints</span><span class="ht-pill g">same table</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'program variant', 0, D.PROGS.length - 1, 1, v, x => { v = Math.round(x); kit.setFrames(build(), true); }, x => D.PROGS[Math.round(x)].label);
    return { frames: build(), render };
  });
})();
