/* VisualCS simulation — safe optimisation: the proof obligation, the aliasing counter-example run on distinct and shared memory (sliders: x, y), the side-effect counter-example, a three-address block through constant folding, CSE and copy propagation, dead-code elimination, and loop-invariant code motion savings (slider: iterations), from VCS.cd */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('safe-compiler-optimisations', function (kit) {
    const D = VCS.cd, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Safe compiler optimisations');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    let X = 3, Y = 3, n = 100;
    const box = (ctx, x, y, w, h, c, t, s, th, a = 0.12) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, a); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h); ctx.restore(); plot.label(ctx, t, x + w / 2, y + (s ? h / 2 - 2 : h / 2 + 5), { size: 13, weight: 800, align: 'center', color: th.text }); if (s) plot.label(ctx, s, x + w / 2, y + h / 2 + 16, { size: 11, align: 'center', color: th.muted }); };
    const show = ([d, a, o, b]) => o ? `${d} = ${a} ${o} ${b}` : `${d} = ${a}`;
    function build() {
      const f = [], P = D.optimise(D.TAC, ['x', 'y', 'z']), d = D.aliasCheck(X, Y, false), al = D.aliasCheck(X, Y, true), se = D.sideEffect(0), L = D.licm(n, 5, 2);
      f.push({ s: 0, kind: 'safe', t: 'A rewrite is safe only if behaviour is identical for every input — one counter-example rejects it', x: 'The compiler must prove the condition, not hope.' });
      f.push({ s: 1, kind: 'alias', d, al, t: `*xp += *yp twice vs *xp += 2·*yp — distinct: ${d.original} vs ${d.optimised} · aliased (xp = yp): ${al.original} vs ${al.optimised} → ${al.safe ? 'equal for these values' : 'UNSAFE'}`, x: 'Only a no-alias proof (alias analysis, restrict) makes it legal.' });
      f.push({ s: 2, kind: 'side', se, t: `f() + f() = ${se.original} but 2·f() = ${se.optimised} when f increments a counter → UNSAFE`, x: 'Merging calls is legal only for pure functions.' });
      [1, 2, 3].forEach(k => f.push({ s: 3, kind: 'tac', P, k, t: `${P[k].name}: ${P[k].code.length} instructions`, x: 'Folding computes constants; CSE reuses b + c for c + b; copies are replaced by their sources.' }));
      f.push({ s: 4, kind: 'tac', P, k: 4, t: `dead-code elimination (live out: x, y, z): ${P[0].code.length} → ${P[4].code.length} instructions`, x: 'Unused assignments go — only because they have no side effects.' });
      f.push({ s: 5, kind: 'licm', L, t: `LICM, ${n} iterations, body 5, 2 invariant: ${L.before} → ${L.after} operations (saved ${L.saved})`, x: 'Savings (n − 1)·i; careful if the loop might run zero times.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'safe') {
        box(ctx, 40, 170, 200, 70, BLUE, 'candidate rewrite', '', th);
        [['no aliasing?', 60], ['no side effects?', 170], ['live / invariant?', 280]].forEach(([l, y]) => { box(ctx, 320, y, 240, 60, AMBER, l, 'proof needed', th); plot.arrow(ctx, 240, 205, 320, y + 30, th.muted, { w: 2 }); plot.arrow(ctx, 560, y + 30, 660, 205, th.muted, { w: 2 }); });
        box(ctx, 660, 140, 280, 60, GREEN, 'all proven → apply', '', th); box(ctx, 660, 220, 280, 60, RED, 'any doubt → keep original', '', th);
        head.innerHTML = '<span class="ht-pill">SAFETY</span><span class="ht-pill b">all inputs</span><span class="ht-pill g">proof obligation</span>';
      } else if (fr.kind === 'alias') {
        plot.label(ctx, 'distinct locations', 250, 40, { size: 15, weight: 800, align: 'center', color: th.text });
        box(ctx, 120, 60, 120, 60, BLUE, `x = ${X}`, 'xp →', th); box(ctx, 270, 60, 120, 60, PURPLE, `y = ${Y}`, 'yp →', th);
        plot.label(ctx, `f1: x = ${X} + ${Y} + ${Y} = ${fr.d.original}`, 120, 170, { size: 16, mono: true, color: th.text }); plot.label(ctx, `f2: x = ${X} + 2·${Y} = ${fr.d.optimised}`, 120, 205, { size: 16, mono: true, color: th.text });
        plot.label(ctx, 'same', 250, 250, { size: 22, weight: 800, align: 'center', color: GREEN });
        plot.label(ctx, 'same location (xp = yp)', 730, 40, { size: 15, weight: 800, align: 'center', color: th.text });
        box(ctx, 670, 60, 120, 60, RED, `x = ${X}`, 'xp, yp →', th);
        plot.label(ctx, `f1: ${X} → ${2 * X} → ${fr.al.original}`, 600, 170, { size: 16, mono: true, color: th.text }); plot.label(ctx, `f2: ${X} + 2·${X} = ${fr.al.optimised}`, 600, 205, { size: 16, mono: true, color: th.text });
        plot.label(ctx, fr.al.safe ? 'same (try x ≠ 0)' : 'DIFFERENT', 730, 250, { size: 22, weight: 800, align: 'center', color: fr.al.safe ? AMBER : RED });
        plot.line(ctx, [[500, 30], [500, 400]], SLATE, 1);
        head.innerHTML = `<span class="ht-pill">ALIASING</span><span class="ht-pill b">${fr.al.original} vs ${fr.al.optimised}</span><span class="ht-pill g">needs no-alias proof</span>`;
      } else if (fr.kind === 'side') {
        plot.label(ctx, 'int c = 0;  int f() { return ++c; }', 500, 50, { size: 17, mono: true, align: 'center', color: th.text });
        box(ctx, 80, 100, 360, 70, BLUE, 'f() + f()', 'original', th); plot.label(ctx, `= 1 + 2 = ${fr.se.original}   (c ends at 2)`, 260, 210, { size: 17, mono: true, align: 'center', color: th.text });
        box(ctx, 560, 100, 360, 70, RED, '2 · f()', 'optimised', th); plot.label(ctx, `= 2 · 1 = ${fr.se.optimised}   (c ends at 1)`, 740, 210, { size: 17, mono: true, align: 'center', color: th.text });
        plot.label(ctx, 'unsafe unless f is pure', 500, 300, { size: 22, weight: 800, align: 'center', color: RED });
        head.innerHTML = `<span class="ht-pill">SIDE EFFECTS</span><span class="ht-pill b">${fr.se.original} vs ${fr.se.optimised}</span><span class="ht-pill g">purity</span>`;
      } else if (fr.kind === 'tac') {
        const a = fr.P[0].code, b = fr.P[fr.k].code;
        plot.label(ctx, 'original', 80, 34, { size: 13, weight: 800, color: th.muted }); plot.label(ctx, fr.P[fr.k].name, 560, 34, { size: 13, weight: 800, color: th.muted });
        a.forEach((c, k) => plot.label(ctx, show(c), 80, 70 + k * 36, { size: 16, mono: true, color: th.text }));
        b.forEach((c, k) => { const changed = fr.k < 4 && show(c) !== show(a[k]); plot.label(ctx, show(c), 560, 70 + k * 36, { size: 16, mono: true, weight: changed ? 800 : 600, color: changed ? GREEN : th.text }); });
        plot.arrow(ctx, 420, 200, 520, 200, th.muted, { w: 2.5 });
        head.innerHTML = `<span class="ht-pill">TAC</span><span class="ht-pill b">${fr.P[fr.k].name}</span><span class="ht-pill g">${a.length} → ${b.length}</span>`;
      } else if (fr.kind === 'licm') {
        const mx = fr.L.before;
        [['before', fr.L.before, RED], ['after hoisting', fr.L.after, GREEN]].forEach(([l, v, c], k) => { const w = (v / mx) * 700; ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.5); ctx.fillRect(200, 100 + k * 110, w, 70); ctx.restore(); plot.label(ctx, l, 180, 142 + k * 110, { size: 15, weight: 800, align: 'right', color: th.text }); plot.label(ctx, String(v), 210 + w, 142 + k * 110, { size: 17, weight: 800, color: th.text }); });
        plot.label(ctx, `saved (n − 1)·i = ${fr.L.saved}`, 500, 360, { size: 20, weight: 800, align: 'center', color: BLUE });
        head.innerHTML = `<span class="ht-pill">LICM</span><span class="ht-pill b">n = ${n}</span><span class="ht-pill g">−${fr.L.saved}</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'x', 0, 6, 1, X, v => { X = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    kit.slider(ctrl, 'y', 0, 6, 1, Y, v => { Y = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    kit.slider(ctrl, 'loop iterations', 1, 200, 1, n, v => { n = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
