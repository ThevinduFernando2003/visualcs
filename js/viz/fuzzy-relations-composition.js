/* VisualCS simulation — fuzzy relations: relation matrices as heat grids, Cartesian product and projections, max-min composition cell by cell with the row/column pairing highlighted, max-product compared, properties and transitive closure of a resemblance matrix with α-level classes (slider: α), and the compositional rule of inference (slider: fact), from VCS.fz */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('fuzzy-relations-composition', function (kit) {
    const F = VCS.fz, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Fuzzy relations and composition');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    let alpha = 0.5, fact = 1;
    const FACTS = [[1, 0, 0], [0, 0.5, 1], [0, 1, 0], [0.3, 0.3, 0.3]];
    const A = [0.2, 1, 0.6], B = [0.7, 0.4];
    function grid(ctx, x, y, M, cs, rl, cl, th, col, hl, title) {
      if (title) plot.label(ctx, title, x + M[0].length * cs / 2, y - 30, { size: 15, weight: 800, align: 'center', color: th.text });
      cl.forEach((c, k) => plot.label(ctx, c, x + k * cs + cs / 2, y - 8, { size: 12, align: 'center', color: th.muted }));
      M.forEach((row, r) => { plot.label(ctx, rl[r], x - 8, y + r * cs + cs / 2 + 5, { size: 12, align: 'right', color: th.muted }); row.forEach((v, c) => { const h = hl && hl(r, c); ctx.save(); ctx.fillStyle = VCS.rgba(h === 'x' ? SLATE : col, h === 'x' ? 0.08 : 0.08 + 0.6 * v); ctx.strokeStyle = h && h !== 'x' ? RED : th.axis; ctx.lineWidth = h && h !== 'x' ? 3 : 1; ctx.fillRect(x + c * cs, y + r * cs, cs, cs); ctx.strokeRect(x + c * cs, y + r * cs, cs, cs); ctx.restore(); if (v !== null) plot.label(ctx, `${v}`, x + c * cs + cs / 2, y + r * cs + cs / 2 + 5, { size: 14, weight: 800, align: 'center', color: th.text }); }); });
    }
    const X = ['x₁', 'x₂'], Y = ['y₁', 'y₂', 'y₃'], Z = ['z₁', 'z₂'];
    function build() {
      const f = [], T = F.compose(F.R, F.S), P = F.compose(F.R, F.S, 'maxprod'), RAB = F.cart(A, B), Ap = FACTS[fact], Bp = F.cri(Ap, RAB);
      f.push({ s: 0, kind: 'mat', t: 'R ⊆ X × Y as a matrix: R(x₁, y₃) = 0.8 means x₁ is strongly related to y₃', x: 'Rows x, columns y; darker = stronger.' });
      f.push({ s: 1, kind: 'cart', t: `A × B = min(μ_A(x), μ_B(y)) with A = [${A.join(', ')}], B = [${B.join(', ')}]`, x: 'Outer product with min.' });
      f.push({ s: 1, kind: 'proj', t: `proj_X R = row maxima [${F.project(F.R, 0).join(', ')}] · proj_Y R = column maxima [${F.project(F.R, 1).join(', ')}]`, x: 'Projection takes the max over the dropped variable.' });
      [[0, 0], [0, 1], [1, 0], [1, 1]].forEach(([i, k]) => { const tr = F.composeTrace(F.R, F.S, i, k); f.push({ s: 2, kind: 'comp', i, k, tr, mode: 'maxmin', t: `(R∘S)(${X[i]}, ${Z[k]}) = max(${tr.map(c => `min(${c.p}, ${c.q})`).join(', ')}) = max(${tr.map(c => c.v).join(', ')}) = ${T[i][k]}`, x: 'Row of R meets column of S: min of each pair, then max.' }); });
      f.push({ s: 3, kind: 'prod', T, P, t: `max-product R∘S = [[${P[0].join(', ')}], [${P[1].join(', ')}]] vs max-min [[${T[0].join(', ')}], [${T[1].join(', ')}]]`, x: 'Product never exceeds min, so max-product ≤ max-min.' });
      const cl = F.closure(F.SIM); let M = F.SIM.map(r => r.slice());
      f.push({ s: 4, kind: 'props', M, t: `reflexive ${F.reflexive(F.SIM)}, symmetric ${F.symmetric(F.SIM)}, transitive ${F.transitive(F.SIM)}: a tolerance, not a similarity`, x: 'Transitive means R∘R ⊆ R; here R∘R has 0.4 where R has 0.' });
      for (let k = 0; k < cl.steps; k++) { const M2 = F.compose(M, M), N = M.map((r, a) => r.map((v, b) => Math.max(v, M2[a][b]))); const ch = N.flatMap((r, a) => r.map((v, b) => v !== M[a][b] ? [a, b] : null)).filter(Boolean); f.push({ s: 4, kind: 'clos', M: N, ch, t: `closure step ${k + 1}: R ← R ∪ (R ∘ R) — ${ch.length} entries raised${ch.length ? '' : ' → stable, now transitive'}`, x: 'Repeat until nothing changes.' }); M = N; }
      f.push({ s: 4, kind: 'cls', M: cl.C, cls: F.alphaClasses(cl.C, alpha), t: `α = ${alpha}: classes ${F.alphaClasses(cl.C, alpha).map(g => '{' + g.map(i => i + 1).join(', ') + '}').join(' ')}`, x: 'Each α-cut of a similarity relation is a crisp equivalence: nested clusterings.' });
      f.push({ s: 5, kind: 'cri', RAB, Ap, Bp, t: `fact A′ = [${Ap.join(', ')}] → B′ = A′ ∘ (A × B) = [${Bp.join(', ')}]`, x: 'Generalised modus ponens: the rule relation passes the fact through.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'mat') {
        grid(ctx, 330, 120, F.R, 90, X, Y, th, BLUE, (r, c) => r === 0 && c === 2, 'R (X × Y)');
        head.innerHTML = '<span class="ht-pill">RELATION</span><span class="ht-pill b">2 × 3</span><span class="ht-pill g">R(x₁,y₃) = 0.8</span>';
      } else if (fr.kind === 'cart') {
        const RAB = F.cart(A, B);
        grid(ctx, 140, 110, A.map(v => [v]), 70, ['a₁', 'a₂', 'a₃'], ['A'], th, BLUE, null, 'A');
        grid(ctx, 330, 60, [B], 70, ['B'], ['b₁', 'b₂'], th, GREEN, null, '');
        grid(ctx, 330, 160, RAB, 70, ['a₁', 'a₂', 'a₃'], ['b₁', 'b₂'], th, PURPLE, null, '');
        plot.label(ctx, 'A × B = min', 610, 240, { size: 18, weight: 800, color: PURPLE }); plot.label(ctx, 'e.g. min(1, 0.7) = 0.7', 610, 270, { size: 14, color: th.text });
        head.innerHTML = '<span class="ht-pill">CARTESIAN</span><span class="ht-pill b">min(μ_A, μ_B)</span><span class="ht-pill g">3 × 2</span>';
      } else if (fr.kind === 'proj') {
        grid(ctx, 300, 110, F.R, 80, X, Y, th, BLUE, null, 'R');
        const px = F.project(F.R, 0), pyv = F.project(F.R, 1);
        grid(ctx, 570, 110, px.map(v => [v]), 80, ['', ''], ['proj X'], th, AMBER, null, '');
        grid(ctx, 300, 300, [pyv], 80, [''], ['', '', ''], th, AMBER, null, '');
        plot.label(ctx, 'row max →', 560, 95, { size: 13, weight: 800, align: 'right', color: AMBER }); plot.label(ctx, '↓ column max (proj Y)', 300, 290, { size: 13, weight: 800, color: AMBER });
        head.innerHTML = '<span class="ht-pill">PROJECTION</span><span class="ht-pill b">max over y</span><span class="ht-pill g">max over x</span>';
      } else if (fr.kind === 'comp') {
        const T = F.compose(F.R, F.S), done = (r, c) => r * 2 + c <= fr.i * 2 + fr.k;
        grid(ctx, 70, 110, F.R, 70, X, Y, th, BLUE, (r) => r === fr.i, 'R');
        grid(ctx, 360, 80, F.S, 70, Y, Z, th, GREEN, (r, c) => c === fr.k, 'S');
        grid(ctx, 590, 110, T.map((row, r) => row.map((v, c) => done(r, c) ? v : null)), 70, X, Z, th, PURPLE, (r, c) => r === fr.i && c === fr.k, 'R ∘ S');
        fr.tr.forEach((c, k) => { const best = c.v === T[fr.i][fr.k]; plot.label(ctx, `min(${c.p}, ${c.q}) = ${c.v}`, 800, 120 + k * 34, { size: 14, mono: true, weight: best ? 800 : 400, color: best ? RED : th.text }); });
        plot.label(ctx, `max → ${T[fr.i][fr.k]}`, 800, 230, { size: 18, weight: 800, color: PURPLE });
        head.innerHTML = `<span class="ht-pill">MAX-MIN</span><span class="ht-pill b">(${X[fr.i]}, ${Z[fr.k]})</span><span class="ht-pill g">= ${T[fr.i][fr.k]}</span>`;
      } else if (fr.kind === 'prod') {
        grid(ctx, 200, 140, fr.T, 90, X, Z, th, PURPLE, null, 'max-min');
        grid(ctx, 600, 140, fr.P, 90, X, Z, th, AMBER, null, 'max-product');
        plot.label(ctx, '≥', 500, 240, { size: 40, weight: 800, align: 'center', color: th.text });
        head.innerHTML = '<span class="ht-pill">COMPARE</span><span class="ht-pill b">min vs ×</span><span class="ht-pill g">product ≤ min</span>';
      } else if (fr.kind === 'props' || fr.kind === 'clos' || fr.kind === 'cls') {
        const L = ['1', '2', '3', '4'], inCls = fr.kind === 'cls' ? (r, c) => fr.cls.some(g => g.includes(r) && g.includes(c)) && fr.M[r][c] >= alpha : null;
        grid(ctx, 120, 90, fr.kind === 'props' ? F.SIM : fr.M, 70, L, L, th, BLUE, fr.kind === 'clos' ? (r, c) => fr.ch.some(([a, b]) => a === r && b === c) : inCls, fr.kind === 'props' ? 'resemblance R' : fr.kind === 'clos' ? 'R ∪ R∘R' : `α-cut ≥ ${alpha}`);
        if (fr.kind === 'props') { [['reflexive', F.reflexive(F.SIM)], ['symmetric', F.symmetric(F.SIM)], ['max-min transitive', F.transitive(F.SIM)]].forEach(([n, ok], k) => plot.label(ctx, `${ok ? '✓' : '✗'} ${n}`, 520, 140 + k * 40, { size: 18, weight: 800, color: ok ? GREEN : RED })); plot.label(ctx, 'R∘R(1,3) = min(0.8, 0.4) = 0.4 > R(1,3) = 0', 520, 280, { size: 14, mono: true, color: th.text }); }
        if (fr.kind === 'clos') plot.label(ctx, fr.ch.length ? `${fr.ch.length} entries raised (red)` : 'no change: transitive', 520, 180, { size: 18, weight: 800, color: fr.ch.length ? RED : GREEN });
        if (fr.kind === 'cls') fr.cls.forEach((g, k) => plot.label(ctx, `class ${k + 1}: {${g.map(i => i + 1).join(', ')}}`, 520, 140 + k * 36, { size: 18, weight: 800, color: [PURPLE, GREEN, AMBER, BLUE][k % 4] }));
        head.innerHTML = fr.kind === 'cls' ? `<span class="ht-pill">α-CLASSES</span><span class="ht-pill b">α = ${alpha}</span><span class="ht-pill g">${fr.cls.length} classes</span>` : `<span class="ht-pill">${fr.kind === 'props' ? 'PROPERTIES' : 'CLOSURE'}</span><span class="ht-pill b">tolerance</span><span class="ht-pill g">${fr.kind === 'clos' && !fr.ch.length ? 'similarity' : '→ similarity'}</span>`;
      } else if (fr.kind === 'cri') {
        grid(ctx, 120, 140, [fr.Ap], 70, ['A′'], ['x₁', 'x₂', 'x₃'], th, BLUE, null, 'fact A′');
        grid(ctx, 420, 110, fr.RAB, 70, ['x₁', 'x₂', 'x₃'], ['y₁', 'y₂'], th, PURPLE, null, 'rule A × B');
        grid(ctx, 700, 140, [fr.Bp], 70, ['B′'], ['y₁', 'y₂'], th, GREEN, null, 'conclusion B′');
        plot.label(ctx, '∘', 375, 185, { size: 30, weight: 800, align: 'center', color: th.text }); plot.label(ctx, '=', 645, 185, { size: 30, weight: 800, align: 'center', color: th.text });
        head.innerHTML = `<span class="ht-pill">INFERENCE</span><span class="ht-pill b">B′ = A′ ∘ R</span><span class="ht-pill g">[${fr.Bp.join(', ')}]</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'α (classes)', 0.1, 1, 0.1, alpha, v => { alpha = Math.round(v * 10) / 10; kit.setFrames(build(), true); }, v => (Math.round(v * 10) / 10).toFixed(1));
    kit.slider(ctrl, 'fact A′', 0, 3, 1, fact, v => { fact = Math.round(v); kit.setFrames(build(), true); }, v => '[' + FACTS[Math.round(v)].join(', ') + ']');
    return { frames: build(), render };
  });
})();
