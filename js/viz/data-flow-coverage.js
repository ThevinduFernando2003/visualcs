/* VisualCS simulation — data-flow coverage: defs and uses annotated on the sumEven control-flow graph, du-paths for X in a branching example, du-paths for the chosen variable grown from each def (slider: variable), all-defs / all-uses / all-du-paths counts, an execution of sumEven(n) and the du-paths it tours (slider: n), and infeasible du-paths, from VCS.qe */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('data-flow-coverage', function (kit) {
    const Q = VCS.qe, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Data-flow coverage');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    const L = Q.DFL, X = Q.DFX, VARS = ['i', 's'];
    const POSL = { 1: [60, 200], 2: [200, 200], 3: [340, 100], 4: [500, 60], 5: [500, 220], 6: [340, 340] }, POSX = { 1: [60, 200], 2: [180, 110], 3: [180, 290], 4: [320, 200], 5: [470, 110], 6: [470, 290] };
    const STMT = { 1: 'i = 0; s = 0', 2: 'while (i < n)', 3: 'if (i % 2 == 0)', 4: 's = s + i', 5: 'i = i + 1', 6: 'return s' };
    const run = n => { const p = [1]; let i = 0; for (;;) { p.push(2); if (i < n) { p.push(3); if (i % 2 === 0) p.push(4); p.push(5); i++; } else { p.push(6); break; } } return p; };
    const P = p => '[' + p.join(', ') + ']';
    let vi = 0, n = 2;
    function graph(ctx, th, G, pos, hl, hc, v, label) {
      const onE = new Set(); if (hl) for (let k = 1; k < hl.length; k++) onE.add(hl[k - 1] + '>' + hl[k]);
      G.E.forEach(([a, b]) => { const [x1, y1] = pos[a], [x2, y2] = pos[b], dx = x2 - x1, dy = y2 - y1, Ln = Math.hypot(dx, dy), ux = dx / Ln * 24, uy = dy / Ln * 24, hit = onE.has(a + '>' + b); plot.arrow(ctx, x1 + ux, y1 + uy, x2 - ux, y2 - uy, hit ? hc : SLATE, { w: hit ? 4 : 2 }); });
      G.N.forEach(m => { const [x, y] = pos[m], d = v && (G.def[m] || []).includes(v), u = v && (G.use[m] || []).includes(v), c = d ? GREEN : u ? BLUE : SLATE, on = hl && hl.includes(m); plot.circle(ctx, x, y, 22, c, { fill: VCS.rgba(on ? hc : c, on ? 0.45 : 0.14), lw: 2.5 }); plot.label(ctx, String(m), x, y + 5, { size: 14, weight: 800, align: 'center', color: th.text }); if (v) plot.label(ctx, (d ? 'def ' : '') + (u ? 'use' : ''), x, y + 40, { size: 10, align: 'center', color: c }); if (label) plot.label(ctx, label(m), x, y - 30, { size: 10, align: 'center', color: th.muted }); });
    }
    const panel = (ctx, th, title, lines) => { plot.label(ctx, title, 620, 34, { size: 13, weight: 800, color: th.text }); lines.slice(0, 14).forEach(([t, c], k) => plot.label(ctx, t, 620, 62 + k * 25, { size: 12, color: c || th.text })); };
    function build() {
      const v = VARS[vi], f = [], dp = Q.duPaths(L.N, L.E, L.def, L.use, v), cr = Q.dfCriteria(dp);
      f.push({ s: 0, kind: 'annot', t: 'sumEven: 1 i = 0, s = 0 · 2 while (i < n) · 3 if (i % 2 == 0) · 4 s += i · 5 i++ · 6 return s', x: 'Green nodes define the variable, blue nodes use it; i++ does both.' });
      const dx = Q.duPaths(X.N, X.E, X.def, X.use, 'X');
      f.push({ s: 1, kind: 'xex', dx, t: `X = 42 at node 1, used at 5 and 6 → du-paths ${dx.map(P).join(' ')}`, x: 'All-defs 1 · all-uses 2 · all-du-paths 4.' });
      dp.forEach((d, k) => f.push({ s: 2, kind: 'du', d, k, dp, v, t: `du-path ${k + 1}/${dp.length} for ${v}: ${P(d)} (def at ${d[0]}, use at ${d[d.length - 1]})`, x: 'Extend from a def until a use; stop when the variable is redefined.' }));
      f.push({ s: 3, kind: 'crit', cr, v, t: `Variable ${v}: all-defs ${cr.adc} TR · all-uses ${cr.auc} TR · all-du-paths ${cr.adupc} TR`, x: 'One per def, one per def–use pair, or every du-path.' });
      const p = run(n), toured = dp.filter(d => Q.isSub(d, p));
      f.push({ s: 4, kind: 'run', p, toured, dp, v, t: `sumEven(${n}) runs ${P(p)} and du-tours ${toured.length}/${dp.length} du-paths for ${v}`, x: 'Add tests (other n) to tour the rest.' });
      f.push({ s: 5, kind: 'inf', t: 'Infeasible: [1, 2, 3, 5] for i (i = 0 is even) and [4, 5, 2, 3, 4] for s (consecutive i alternate parity)', x: 'Hierarchy: complete path ⊒ all-du-paths ⊒ all-uses ⊒ all-defs; all-uses ⊒ edge.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), v = VARS[vi];
      if (fr.kind === 'annot') { graph(ctx, th, L, POSL, null, PURPLE, v, m => STMT[m]); panel(ctx, th, `defs and uses of ${v}`, L.N.map(m => [`${m}: def ${(L.def[m] || []).join(', ') || '—'} · use ${(L.use[m] || []).join(', ') || '—'}`])); head.innerHTML = `<span class="ht-pill">DEFS & USES</span><span class="ht-pill b">variable ${v}</span><span class="ht-pill g">annotate</span>`; }
      else if (fr.kind === 'xex') { graph(ctx, th, X, POSX, fr.dx[0], AMBER, 'X'); panel(ctx, th, 'du-paths for X', fr.dx.map(d => [P(d), AMBER])); plot.label(ctx, 'Z defined at 5 and 6 (Z = X·2, Z = X − 8)', 620, 200, { size: 12, color: th.muted }); head.innerHTML = '<span class="ht-pill">EXAMPLE</span><span class="ht-pill b">4 du-paths</span><span class="ht-pill g">1 / 2 / 4</span>'; }
      else if (fr.kind === 'du') { graph(ctx, th, L, POSL, fr.d, PURPLE, fr.v); panel(ctx, th, `du-paths for ${fr.v}`, fr.dp.map((d, k) => [P(d), k === fr.k ? PURPLE : th.muted])); head.innerHTML = `<span class="ht-pill">DU-PATHS</span><span class="ht-pill b">${fr.k + 1}/${fr.dp.length}</span><span class="ht-pill g">def ${fr.d[0]} → use ${fr.d[fr.d.length - 1]}</span>`; }
      else if (fr.kind === 'crit') {
        [['All-defs', fr.cr.adc, GREEN], ['All-uses', fr.cr.auc, BLUE], ['All-du-paths', fr.cr.adupc, PURPLE]].forEach(([nm, c, col], k) => { const x = 160 + k * 240, h = c / Math.max(10, fr.cr.adupc) * 260; ctx.save(); ctx.fillStyle = VCS.rgba(col, 0.55); ctx.fillRect(x, 340 - h, 150, h); ctx.restore(); plot.label(ctx, String(c), x + 75, 330 - h, { size: 20, weight: 800, align: 'center', color: col }); plot.label(ctx, nm, x + 75, 365, { size: 14, weight: 800, align: 'center', color: th.text }); });
        plot.label(ctx, `du-pairs: ${fr.cr.pairs.join('  ')}`, 500, 400, { size: 12, align: 'center', color: th.muted });
        head.innerHTML = `<span class="ht-pill">CRITERIA</span><span class="ht-pill b">${fr.v}</span><span class="ht-pill g">${fr.cr.adc} / ${fr.cr.auc} / ${fr.cr.adupc}</span>`;
      } else if (fr.kind === 'run') { graph(ctx, th, L, POSL, fr.p, GREEN, fr.v); panel(ctx, th, `toured by n = ${n}`, fr.dp.map(d => [P(d) + (fr.toured.includes(d) ? '  ✓' : ''), fr.toured.includes(d) ? GREEN : th.muted])); plot.label(ctx, P(fr.p), 60, 410, { size: 12, color: GREEN }); head.innerHTML = `<span class="ht-pill">EXECUTION</span><span class="ht-pill b">n = ${n}</span><span class="ht-pill g">${fr.toured.length}/${fr.dp.length} toured</span>`; }
      else if (fr.kind === 'inf') {
        graph(ctx, th, L, POSL, vi === 0 ? [1, 2, 3, 5] : [4, 5, 2, 3, 4], RED, v);
        ['i = 0 on the first pass → 3 always goes to 4', 'consecutive values of i alternate even / odd', '→ document infeasible du-paths', '', 'complete path ⊒ all-du-paths ⊒ all-uses ⊒ all-defs', 'all-uses ⊒ edge coverage'].forEach((t, k) => plot.label(ctx, t, 620, 80 + k * 28, { size: 13, color: k < 3 ? RED : th.text }));
        head.innerHTML = '<span class="ht-pill">INFEASIBLE</span><span class="ht-pill b">logic forbids</span><span class="ht-pill g">hierarchy</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'variable', 0, 1, 1, vi, v => { vi = Math.round(v); kit.setFrames(build(), true); }, v => VARS[Math.round(v)]);
    kit.slider(ctrl, 'input n', 0, 4, 1, n, v => { n = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
