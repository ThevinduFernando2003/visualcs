/* VisualCS simulation — LLM evaluation: the 20-item golden set, per-item exact match and token F1 for two versions, judge-vs-human confusion with agreement and Cohen's kappa, pairwise verdicts in both orders exposing position bias, the paired-bootstrap distribution with its 95 % interval and a sample-size curve, and per-category regression gates (sliders: tolerance, effect size), from VCS.leval */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('llm-evaluation', function (kit) {
    const E = VCS.leval, plot = VCS.plot, S = E.scores();
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 440, 'LLM evaluation');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#64748b';
    const CAT = { fact: BLUE, math: PURPLE, format: AMBER };
    const J = [...S.map(s => +(s.jA >= 4)), ...S.map(s => +(s.jB >= 4))], HU = [...S.map(s => +(s.ha >= 4)), ...S.map(s => +(s.hb >= 4))], KJ = E.kappa(J, HU);
    const BS = E.bootstrap(S.map(s => s.emA), S.map(s => s.emB));
    let tol = 10, delta = 5;
    const cut = (s, n) => s.length > n ? s.slice(0, n - 1) + '…' : s;
    function build() {
      const f = [], sum = k => S.reduce((a, s) => a + s[k], 0), pw = E.pairwise(), gate = E.gate(S, tol / 100);
      f.push({ s: 0, kind: 'gold', t: '20 golden items: 7 fact, 7 math, 6 format, each with a reference answer and the outputs of versions A and B', x: 'A fixed, categorised set makes versions comparable; categories stop averages hiding problems.' });
      f.push({ s: 1, kind: 'metrics', t: `exact match A ${sum('emA')}/20, B ${sum('emB')}/20 · mean token F1 A ${(sum('f1A') / 20).toFixed(3)}, B ${(sum('f1B') / 20).toFixed(3)}`, x: 'Exact match is strict (units and wording count); F1 gives partial credit for overlapping words.' });
      f.push({ s: 2, kind: 'judge', t: `judge vs human pass/fail on 40 answers: agreement ${(KJ.po * 100).toFixed(1)} %, chance ${(KJ.pe * 100).toFixed(1)} % → κ = ${KJ.k.toFixed(2)}`, x: 'Check a judge against human labels before trusting it; κ discounts agreement you would get by luck.' });
      f.push({ s: 3, kind: 'pair', pw, t: `pairwise judge: A wins ${pw.aWhenFirst}/20 when shown first, ${pw.aWhenSecond}/20 when shown second → ${pw.inconsistent} verdicts depend only on order`, x: 'Run every comparison in both orders and count only consistent wins (or call them ties).' });
      f.push({ s: 4, kind: 'boot', t: `paired bootstrap of EM(A) − EM(B): mean ${BS.mean.toFixed(2)}, 95 % CI [${BS.lo.toFixed(2)}, ${BS.hi.toFixed(2)}] · to detect ${delta} points at 80 % pass rate: n ≈ ${E.sampleSize(0.8, delta / 100).toLocaleString('en')} per version`, x: 'With 20 items the interval spans zero: the gap could be noise.' });
      f.push({ s: 5, kind: 'gate', gate, t: `gate, tolerance ${tol} points: ` + gate.map(g => `${g.cat} ${(g.a * 100).toFixed(0)} → ${(g.b * 100).toFixed(0)} % ${g.fail ? 'FAIL' : 'ok'}`).join(' · ') + (gate.some(g => g.fail) ? ' → block release' : ' → release'), x: 'Gate per category: a flat average can hide a broken capability.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'gold') {
        const rows = [['cat', 'question', 'reference', 'A', 'B'], ...S.map(s => [s.cat, cut(s.q, 40), s.ref, cut(s.a, 22), cut(s.b, 30)])];
        plot.table(ctx, 10, 6, rows, { colW: [60, 330, 110, 190, 290], rowH: 20.5, head: true, size: 10.5, color: (r, c) => r && !c ? CAT[S[r - 1].cat] : null });
        head.innerHTML = '<span class="ht-pill">GOLDEN SET</span><span class="ht-pill b">20 items</span>';
      } else if (fr.kind === 'metrics') {
        const cw = 44, x0 = 120;
        ['EM A', 'EM B', 'F1 A', 'F1 B'].forEach((n, r) => plot.label(ctx, n, x0 - 12, 70 + r * 60, { size: 14, weight: 800, align: 'right', color: th.text }));
        S.forEach((s, j) => { const x = x0 + j * cw; plot.label(ctx, String(j + 1), x + cw / 2 - 2, 38, { size: 11, align: 'center', color: CAT[s.cat] });
          [s.emA, s.emB, s.f1A, s.f1B].forEach((v, r) => { ctx.fillStyle = VCS.rgba(v >= 0.999 ? GREEN : v > 0 ? AMBER : RED, 0.25 + 0.55 * (v > 0 ? v : 1)); ctx.fillRect(x, 46 + r * 60, cw - 4, 44); plot.label(ctx, r < 2 ? String(v) : v.toFixed(2), x + cw / 2 - 2, 73 + r * 60, { size: 11, weight: 800, align: 'center', color: th.text }); }); });
        plot.label(ctx, `item 1: A said “${S[0].a}” for reference “${S[0].ref}” → EM 0, F1 ${S[0].f1A.toFixed(2)}, human ${S[0].ha}/5`, 40, 330, { size: 13, color: th.text });
        plot.label(ctx, `item 18: A said “${S[17].a}” for “${S[17].ref}” → EM 1 after lower-casing, but human ${S[17].ha}/5 (asked for lower case)`, 40, 360, { size: 13, color: th.text });
        Object.entries(CAT).forEach(([c, col], j) => plot.label(ctx, c, 40 + j * 90, 410, { size: 13, weight: 800, color: col }));
        head.innerHTML = '<span class="ht-pill">EM & F1</span>';
      } else if (fr.kind === 'judge') {
        const cell = (j, h) => J.filter((v, k) => v === j && HU[k] === h).length;
        plot.table(ctx, 40, 60, [['', 'human pass', 'human fail'], ['judge pass', String(cell(1, 1)), String(cell(1, 0))], ['judge fail', String(cell(0, 1)), String(cell(0, 0))]], { colW: [140, 130, 130], rowH: 56, head: true, size: 16, fill: (r, c) => r && c ? VCS.rgba(r === c ? GREEN : RED, 0.25) : null });
        [[`p_o = ${KJ.po.toFixed(3)}`, th.text], [`p_e = ${KJ.pe.toFixed(3)}`, th.text], [`κ = (p_o − p_e)/(1 − p_e) = ${KJ.k.toFixed(2)}`, GREEN]].forEach(([s, c], j) => plot.label(ctx, s, 40, 270 + j * 32, { size: 16, weight: 800, mono: true, color: c }));
        const v = S[15]; plot.label(ctx, 'verbosity bias', 520, 80, { size: 15, weight: 800, color: PURPLE }); plot.label(ctx, `Q: ${v.q}`, 520, 115, { size: 13, color: th.text }); plot.label(ctx, `B: “${v.b}”`, 520, 145, { size: 13, color: th.text }); plot.label(ctx, `judge ${v.jB}/5 · human ${v.hb}/5`, 520, 180, { size: 15, weight: 800, color: RED });
        plot.label(ctx, 'the rubric said “yes or no”; the judge rewarded length', 520, 210, { size: 12, color: th.muted });
        head.innerHTML = `<span class="ht-pill">JUDGE</span><span class="ht-pill g">κ = ${KJ.k.toFixed(2)}</span>`;
      } else if (fr.kind === 'pair') {
        const pw = fr.pw;
        [['A shown first', pw.aWhenFirst, BLUE], ['A shown second', pw.aWhenSecond, PURPLE]].forEach(([n, v, c], j) => { const y = 70 + j * 80; plot.label(ctx, n, 40, y + 28, { size: 15, weight: 800, color: c }); ctx.fillStyle = VCS.rgba(c, 0.55); ctx.fillRect(220, y, v * 30, 44); plot.label(ctx, `A wins ${v}/20`, 230 + v * 30, y + 28, { size: 14, mono: true, color: th.text }); });
        S.forEach((s, j) => { const w1 = E.pair(s.a, s.b, s.ref) === 'first' ? 'A' : 'B', w2 = E.pair(s.b, s.a, s.ref) === 'first' ? 'B' : 'A', x = 40 + j * 46, ok = w1 === w2; ctx.fillStyle = VCS.rgba(ok ? (w1 === 'A' ? BLUE : PURPLE) : AMBER, 0.45); ctx.fillRect(x, 270, 40, 60); plot.label(ctx, `${w1}/${w2}`, x + 20, 305, { size: 12, weight: 800, align: 'center', color: th.text }); });
        plot.label(ctx, 'each item: winner with A first / winner with B first — amber = verdict flipped with order', 40, 360, { size: 12, color: th.muted });
        head.innerHTML = `<span class="ht-pill">POSITION BIAS</span><span class="ht-pill r">${pw.inconsistent} flips</span>`;
      } else if (fr.kind === 'boot') {
        const bins = new Map(); BS.diffs.forEach(d => { const b = Math.round(d * 20) / 20; bins.set(b, (bins.get(b) || 0) + 1); }); const mx = Math.max(...bins.values());
        const X = v => 60 + (v + 0.4) / 1.2 * 520, base = 360;
        [...bins.entries()].forEach(([b, c]) => { const inCI = b >= BS.lo - 1e-9 && b <= BS.hi + 1e-9; ctx.fillStyle = VCS.rgba(inCI ? BLUE : SLATE, 0.55); ctx.fillRect(X(b) - 10, base - c / mx * 280, 20, c / mx * 280); });
        [-0.4, -0.2, 0, 0.2, 0.4, 0.6, 0.8].forEach(v => plot.label(ctx, v.toFixed(1), X(v), base + 18, { size: 11, align: 'center', color: th.muted }));
        plot.line(ctx, [[X(0), 60], [X(0), base]], RED, 2, [5, 4]); plot.label(ctx, 'no difference', X(0) + 6, 70, { size: 12, color: RED });
        plot.label(ctx, `95 % CI [${BS.lo.toFixed(2)}, ${BS.hi.toFixed(2)}]`, X(BS.lo), 50, { size: 13, weight: 800, color: BLUE });
        plot.label(ctx, 'EM(A) − EM(B), 2 000 resamples', 320, 410, { size: 12, align: 'center', color: th.muted });
        const sx = d => 640 + (d - 2) / 18 * 320, sy = n => 360 - Math.log10(n) / 4 * 300;
        const pts = []; for (let d = 2; d <= 20; d++) pts.push([sx(d), sy(E.sampleSize(0.8, d / 100))]); plot.line(ctx, pts, GREEN, 3);
        [10, 100, 1000, 10000].forEach(n => plot.label(ctx, String(n), 632, sy(n) + 4, { size: 11, align: 'right', color: th.muted }));
        plot.circle(ctx, sx(delta), sy(E.sampleSize(0.8, delta / 100)), 7, RED, { fill: true }); plot.label(ctx, `Δ ${delta} pts → n ≈ ${E.sampleSize(0.8, delta / 100).toLocaleString('en')}`, 700, 60, { size: 13, weight: 800, color: RED });
        [2, 5, 10, 15, 20].forEach(d => plot.label(ctx, String(d), sx(d), 378, { size: 11, align: 'center', color: th.muted }));
        plot.label(ctx, 'effect to detect (points)', 800, 400, { size: 12, align: 'center', color: th.muted });
        head.innerHTML = '<span class="ht-pill">UNCERTAINTY</span><span class="ht-pill r">CI includes 0</span>';
      } else {
        fr.gate.forEach((g, j) => { const y = 60 + j * 110, c = CAT[g.cat]; plot.label(ctx, g.cat, 40, y + 30, { size: 16, weight: 800, color: c }); [[g.a, 'A'], [g.b, 'B']].forEach(([v, n], k) => { ctx.fillStyle = VCS.rgba(k ? (g.fail ? RED : GREEN) : SLATE, 0.55); ctx.fillRect(160, y + k * 40, v * 500, 32); plot.label(ctx, `${n} ${(v * 100).toFixed(0)} %`, 172 + Math.max(v, k ? g.a - tol / 100 : v) * 500, y + 22 + k * 40, { size: 13, mono: true, color: th.text }); });
          plot.line(ctx, [[160 + (g.a - tol / 100) * 500, y + 36], [160 + (g.a - tol / 100) * 500, y + 76]], AMBER, 3); plot.label(ctx, g.fail ? `✗ −${(g.drop * 100).toFixed(0)} pts` : '✓', 800, y + 50, { size: 16, weight: 800, color: g.fail ? RED : GREEN }); });
        plot.label(ctx, `amber tick = A’s score − ${tol} points (lowest allowed for B)`, 40, 420, { size: 12, color: th.muted });
        head.innerHTML = `<span class="ht-pill">GATE</span>` + (fr.gate.some(g => g.fail) ? '<span class="ht-pill r">block</span>' : '<span class="ht-pill g">ship</span>');
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'regression tolerance (points)', 0, 60, 5, tol, v => { tol = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    kit.slider(ctrl, 'effect to detect (points)', 2, 20, 1, delta, v => { delta = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
