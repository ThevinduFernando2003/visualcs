/* VisualCS simulation — syntax-based testing: a BNF grammar and the strings it derives up to a depth (slider: depth), grammar mutation into invalid strings, mutants of min(A, B) by operator, a kill matrix filled test by test with strong and weak kills (slider: tests), and the rising mutation score, from VCS.qe */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('mutation-syntax-testing', function (kit) {
    const Q = VCS.qe, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Grammars and mutation testing');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    let depth = 4, nt = 4;
    const box = (ctx, x, y, w, h, c, t, s, th, a = 0.12) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, a); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h); ctx.restore(); plot.label(ctx, t, x + w / 2, y + (s ? h / 2 - 2 : h / 2 + 5), { size: 13, weight: 800, align: 'center', color: th.text }); if (s) plot.label(ctx, s, x + w / 2, y + h / 2 + 16, { size: 11, align: 'center', color: th.muted }); };
    function build() {
      const f = [], gs = Q.grammarStats(Q.GRAMMAR), ds = Q.derive(Q.GRAMMAR, 'expr', depth);
      f.push({ s: 0, kind: 'gram', gs, t: `Grammar: ${gs.nonterminals} non-terminals, ${gs.productions} productions, terminals {${gs.terminals.join(' ')}}`, x: 'TSC: every terminal · PDC: every production · DC: every string (infinite here).' });
      f.push({ s: 1, kind: 'derive', ds, t: `Derivation depth ≤ ${depth}: ${ds.length} valid strings; 1, 2 and (1+2) already achieve production coverage`, x: 'Valid strings test that correct input is accepted.' });
      f.push({ s: 2, kind: 'gmut', t: 'Grammar mutation: delete, duplicate or replace a symbol in a production → invalid strings such as 1+, (1, 1++2, )2(', x: 'Invalid inputs test error handling; ground strings are the valid originals.' });
      f.push({ s: 3, kind: 'mutants', t: 'Six mutants of min(A, B) from operators SVR, ROR, ABS; Δ3 (B < minVal) is equivalent because minVal = A there', x: 'Each mutant has exactly one change; stillborn ones are discarded.' });
      for (let k = 1; k <= nt; k++) { const m = Q.mutate(Q.MTESTS.slice(0, k)); f.push({ s: 4, kind: 'matrix', k, m, t: `Test ${k} = (${Q.MTESTS[k - 1].join(', ')}): killed ${m.killed}/${m.killed + m.live} non-equivalent mutants → score ${m.score}`, x: 'Strong kill: outputs differ. Weak kill: state differs right after the change.' }); }
      const scores = [1, 2, 3, 4].slice(0, nt).map(k => Q.mutate(Q.MTESTS.slice(0, k)).score);
      f.push({ s: 5, kind: 'score', scores, t: `Mutation score by tests: ${scores.join(' → ')} (killed / (total − equivalent))`, x: 'Live mutants show exactly which tests are missing.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'gram') {
        ['expr ::= term  |  term "+" expr', 'term ::= num  |  "(" expr ")"', 'num  ::= "1"  |  "2"'].forEach((l, k) => plot.label(ctx, l, 60, 70 + k * 40, { size: 17, color: th.text }));
        const T = { e: [700, 50, 'expr'], t: [700, 120, 'term'], lp: [600, 200, '('], e2: [700, 200, 'expr'], rp: [800, 200, ')'], t2: [620, 270, 'term'], pl: [700, 270, '+'], e3: [780, 270, 'expr'], n1: [620, 330, 'num'], t3: [780, 330, 'term'], o1: [620, 390, '1'], n2: [780, 390, 'num → 2'] };
        [['e', 't'], ['t', 'lp'], ['t', 'e2'], ['t', 'rp'], ['e2', 't2'], ['e2', 'pl'], ['e2', 'e3'], ['t2', 'n1'], ['e3', 't3'], ['n1', 'o1'], ['t3', 'n2']].forEach(([a, b]) => plot.line(ctx, [[T[a][0], T[a][1] + 10], [T[b][0], T[b][1] - 14]], SLATE, 1.5));
        Object.values(T).forEach(([x, y, s]) => { const term = /^[()+12]$/.test(s); plot.label(ctx, s, x, y + 5, { size: 14, weight: 800, align: 'center', color: term ? AMBER : PURPLE }); });
        plot.label(ctx, 'derivation of (1+2)', 700, 420, { size: 12, align: 'center', color: th.muted });
        plot.label(ctx, `terminals ${fr.gs.terminals.length} · productions ${fr.gs.productions}`, 60, 220, { size: 14, weight: 800, color: th.text });
        head.innerHTML = '<span class="ht-pill">BNF</span><span class="ht-pill b">6 productions</span><span class="ht-pill g">5 terminals</span>';
      } else if (fr.kind === 'derive') {
        fr.ds.slice(0, 60).forEach((s, k) => plot.label(ctx, s, 60 + (k % 6) * 150, 60 + Math.floor(k / 6) * 32, { size: 14, color: ['1', '2', '(1+2)'].includes(s) ? GREEN : th.text }));
        if (fr.ds.length > 60) plot.label(ctx, `… ${fr.ds.length - 60} more`, 60, 400, { size: 13, color: th.muted });
        head.innerHTML = `<span class="ht-pill">DERIVATIONS</span><span class="ht-pill b">depth ${depth}</span><span class="ht-pill g">${fr.ds.length} strings</span>`;
      } else if (fr.kind === 'gmut') {
        [['(1+2)', '1+', 'delete "expr" after +'], ['(1+2)', '(1', 'delete ")"'], ['1+2', '1++2', 'duplicate "+"'], ['(2)', ')2(', 'swap brackets']].forEach(([g, m, how], k) => { const y = 60 + k * 80; box(ctx, 80, y, 180, 56, GREEN, g, 'ground string', th); plot.arrow(ctx, 270, y + 28, 380, y + 28, th.muted, { w: 2, label: how }); box(ctx, 390, y, 180, 56, RED, m, 'invalid', th); plot.label(ctx, 'parser must reject cleanly', 600, y + 33, { size: 12, color: th.muted }); });
        head.innerHTML = '<span class="ht-pill">GRAMMAR MUTATION</span><span class="ht-pill b">invalid inputs</span><span class="ht-pill g">error handling</span>';
      } else if (fr.kind === 'mutants') {
        plot.label(ctx, 'int min(A, B) { minVal = A; if (B < A) minVal = B; return minVal; }', 500, 40, { size: 14, weight: 800, align: 'center', color: th.text });
        Q.MUTANTS.forEach((m, k) => { const y = 70 + k * 56; box(ctx, 80, y, 840, 46, m.equivalent ? SLATE : PURPLE, '', '', th, m.equivalent ? 0.06 : 0.1); plot.label(ctx, `${m.id}  ${m.op}`, 100, y + 28, { size: 14, weight: 800, color: th.text }); plot.label(ctx, m.code + (m.equivalent ? '   ← equivalent' : ''), 260, y + 28, { size: 14, color: m.equivalent ? th.muted : th.text }); });
        head.innerHTML = '<span class="ht-pill">MUTANTS</span><span class="ht-pill b">6</span><span class="ht-pill g">1 equivalent</span>';
      } else if (fr.kind === 'matrix') {
        const tests = Q.MTESTS.slice(0, fr.k), x0 = 260, cw = 150;
        tests.forEach((t, c) => plot.label(ctx, `(${t.join(', ')})`, x0 + c * cw + cw / 2, 50, { size: 14, weight: 800, align: 'center', color: c === fr.k - 1 ? BLUE : th.text }));
        Q.MUTANTS.forEach((m, r) => { const y = 70 + r * 52; plot.label(ctx, `${m.id} ${m.op}`, 80, y + 30, { size: 13, weight: 800, color: th.text }); tests.forEach(([a, b], c) => { const st = m.run(a, b) !== Q.minOrig(a, b), wk = m.infect(a, b), col = m.equivalent ? SLATE : st ? GREEN : wk ? AMBER : SLATE; ctx.save(); ctx.fillStyle = VCS.rgba(col, st || wk ? 0.45 : 0.08); ctx.fillRect(x0 + c * cw + 10, y + 4, cw - 20, 40); ctx.restore(); plot.label(ctx, m.equivalent ? 'equiv.' : st ? 'strong' : wk ? 'weak' : '—', x0 + c * cw + cw / 2, y + 29, { size: 12, weight: 800, align: 'center', color: th.text }); }); const row = fr.m.rows[r]; plot.label(ctx, row.equivalent ? 'excluded' : row.strong ? 'dead' : 'live', 910, y + 30, { size: 13, weight: 800, align: 'right', color: row.equivalent ? th.muted : row.strong ? GREEN : RED }); });
        head.innerHTML = `<span class="ht-pill">KILL MATRIX</span><span class="ht-pill b">${fr.k} test${fr.k > 1 ? 's' : ''}</span><span class="ht-pill g">score ${fr.m.score}</span>`;
      } else if (fr.kind === 'score') {
        fr.scores.forEach((s, k) => { const x = 160 + k * 190, h = s * 280; ctx.save(); ctx.fillStyle = VCS.rgba(s === 1 ? GREEN : BLUE, 0.55); ctx.fillRect(x, 360 - h, 120, h); ctx.restore(); plot.label(ctx, String(s), x + 60, 350 - h, { size: 18, weight: 800, align: 'center', color: th.text }); plot.label(ctx, `+ (${Q.MTESTS[k].join(', ')})`, x + 60, 385, { size: 13, align: 'center', color: th.muted }); });
        head.innerHTML = `<span class="ht-pill">SCORE</span><span class="ht-pill b">${fr.scores[fr.scores.length - 1]}</span><span class="ht-pill g">killed / non-equivalent</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'derivation depth', 2, 6, 1, depth, v => { depth = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    kit.slider(ctrl, 'tests in set', 1, 4, 1, nt, v => { nt = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
