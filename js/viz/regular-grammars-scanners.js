/* VisualCS simulation — a(b|cd)* as regex, automaton and right-linear grammar; Arden's rule back to the regex; the minimal DFA's transition table; a table-driven scan character by character (slider: input string); the hard-coded scanner's blocks; accepted-string counts by length (slider: max length), from VCS.cd */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('regular-grammars-scanners', function (kit) {
    const D = VCS.cd, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Regular grammars and scanners');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    const INPUTS = ['abcdb', 'acd', 'ab', 'a', 'ac', 'acdd', 'b'];
    let inp = 0, maxL = 7;
    const box = (ctx, x, y, w, h, c, t, s, th, a = 0.12) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, a); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h); ctx.restore(); plot.label(ctx, t, x + w / 2, y + (s ? h / 2 - 2 : h / 2 + 5), { size: 13, weight: 800, align: 'center', color: th.text }); if (s) plot.label(ctx, s, x + w / 2, y + h / 2 + 16, { size: 11, align: 'center', color: th.muted }); };
    const P = { 0: [160, 180], 1: [480, 180], 2: [800, 180], dead: [480, 350] };
    function dfa(ctx, th, cur, showDead) {
      const R = 38;
      plot.arrow(ctx, 60, 180, 160, 180, th.muted, { r2: R, w: 2 });
      plot.arrow(ctx, ...P[0], ...P[1], BLUE, { r1: R, r2: R, label: 'a' });
      plot.arrow(ctx, ...P[1], ...P[2], BLUE, { r1: R, r2: R, bend: 0.18, label: 'c' });
      plot.arrow(ctx, ...P[2], ...P[1], BLUE, { r1: R, r2: R, bend: 0.18, label: 'd' });
      plot.arrow(ctx, ...P[1], ...P[1], BLUE, { r2: R, label: 'b' });
      if (showDead) { [[0, 'b c d'], [1, 'a d'], [2, 'a b c']].forEach(([q, l]) => plot.arrow(ctx, ...P[q], ...P.dead, SLATE, { r1: R, r2: 30, dash: [5, 4], label: l, w: 1.5 })); }
      [0, 1, 2].forEach(q => { const on = cur === q; plot.circle(ctx, ...P[q], R, on ? AMBER : PURPLE, { fill: VCS.rgba(on ? AMBER : PURPLE, on ? 0.35 : 0.1), lw: on ? 4 : 2 }); if (q === 1) plot.circle(ctx, ...P[q], R - 6, on ? AMBER : PURPLE, { lw: 2 }); plot.label(ctx, 'S' + q, P[q][0], P[q][1] + 6, { size: 17, weight: 800, align: 'center', color: th.text }); });
      if (showDead) { const on = cur === 'dead'; plot.circle(ctx, ...P.dead, 30, RED, { fill: VCS.rgba(RED, on ? 0.4 : 0.08), lw: on ? 4 : 1.5 }); plot.label(ctx, 'dead', P.dead[0], P.dead[1] + 5, { size: 13, weight: 800, align: 'center', color: th.text }); }
    }
    function build() {
      const f = [], s = INPUTS[inp], r = D.scanTable(s), h = D.scanHard(s);
      f.push({ s: 0, kind: 'three', t: 'One language, three notations: regex a(b|cd)* · minimal DFA (S1 accepting) · right-linear grammar', x: 'All three describe exactly the same set of strings.' });
      f.push({ s: 1, kind: 'grammar', t: 'Automaton → grammar: p –x→ q gives P → xQ, accepting P gives P → ε. Arden’s rule solves it back to a(b + cd)*', x: 'X = αX + β ⇒ X = α*β.' });
      f.push({ s: 2, kind: 'table', t: 'Transition table T[state][char]; a blank cell means the dead state', x: 'A table-driven scanner only needs this table and a generic loop.' });
      for (let k = 0; k <= s.length; k++) {
        const q = r.trace[Math.min(k, r.trace.length - 1)], dead = k >= r.trace.length - 1 && r.trace[r.trace.length - 1] === 'dead';
        const last = k === s.length || q === 'dead';
        f.push({ s: 3, kind: 'scan', k, q, s, r, t: last ? `Scan "${s}": ${r.trace.map(z => z === 'dead' ? 'dead' : 'S' + z).join(' → ')} → ${r.ok ? 'ACCEPT (ended in S1)' : dead ? 'REJECT (dead state)' : 'REJECT (ended in non-accepting state)'}` : `state := T[${'S' + q}]['${s[k]}']`, x: 'Accept only if the whole input is consumed and the last state is accepting.' });
        if (last) break;
      }
      f.push({ s: 4, kind: 'hard', h, s, t: `Hard-coded scanner on "${s}": ${h.trace.join(' → ')} → ${h.ok ? 'accept' : 'reject'} (agrees with the table: ${h.ok === r.ok})`, x: 'Each state is a block of code; each transition is a branch.' });
      const counts = []; for (let L = 1; L <= maxL; L++) counts.push(D.countAccepted(L) - D.countAccepted(L - 1));
      f.push({ s: 5, kind: 'count', counts, t: `Accepted strings by length 1…${maxL}: ${counts.join(', ')} (Fibonacci) · total ${D.countAccepted(maxL)}`, x: 'Each string extends a shorter one by b (1 char) or cd (2 chars).', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'three') {
        box(ctx, 40, 30, 280, 60, BLUE, 'a(b | cd)*', 'regular expression', th); box(ctx, 360, 30, 280, 60, PURPLE, 'minimal DFA', 'below', th); box(ctx, 680, 30, 280, 60, GREEN, 'S → aA · A → bA | cB | ε · B → dA', 'right-linear grammar', th);
        ctx.save(); ctx.translate(0, 60); dfa(ctx, th, null, false); ctx.restore();
        head.innerHTML = '<span class="ht-pill">NOTATIONS</span><span class="ht-pill b">regex</span><span class="ht-pill g">automaton · grammar</span>';
      } else if (fr.kind === 'grammar') {
        D.rightLinear().forEach(([l, r], k) => plot.label(ctx, `${l} → ${r}`, 80, 70 + k * 40, { size: 18, weight: 800, mono: true, color: r === 'ε' ? GREEN : th.text }));
        ['B = dA', 'A = bA + cB + ε = bA + cdA + ε', 'A = (b + cd)A + ε', 'Arden ⇒ A = (b + cd)* ε = (b + cd)*', 'S = aA = a(b + cd)*'].forEach((l, k) => plot.label(ctx, l, 460, 70 + k * 50, { size: 17, weight: k === 4 ? 800 : 600, mono: true, color: k === 4 ? BLUE : th.text }));
        plot.label(ctx, 'productions', 80, 320, { size: 12, color: th.muted }); plot.label(ctx, 'solve as equations', 460, 330, { size: 12, color: th.muted });
        head.innerHTML = '<span class="ht-pill">GRAMMAR</span><span class="ht-pill b">5 productions</span><span class="ht-pill g">Arden’s rule</span>';
      } else if (fr.kind === 'table') {
        const rows = [['state', 'a', 'b', 'c', 'd', 'accept?'], ['→ S0', 'S1', '', '', '', 'no'], ['S1', '', 'S1', 'S2', '', 'yes'], ['S2', '', '', '', 'S1', 'no']];
        plot.table(ctx, 200, 80, rows, { colW: [120, 90, 90, 90, 90, 110], rowH: 56, head: true, size: 18, fill: (r, c) => r > 0 && c > 0 && c < 5 && rows[r][c] ? VCS.rgba(BLUE, 0.15) : null });
        plot.label(ctx, 'driver:  q := S0;  for ch in input: q := T[q][ch] (blank → reject);  accept iff q ∈ F', 500, 360, { size: 15, mono: true, align: 'center', color: th.text });
        head.innerHTML = '<span class="ht-pill">TABLE</span><span class="ht-pill b">3 × 4</span><span class="ht-pill g">dead state implicit</span>';
      } else if (fr.kind === 'scan') {
        dfa(ctx, th, fr.q, true);
        [...fr.s].forEach((ch, k) => { const x = 330 + k * 50; box(ctx, x, 30, 44, 44, k < fr.k ? SLATE : k === fr.k ? AMBER : BLUE, ch, '', th, k === fr.k ? 0.35 : 0.1); });
        head.innerHTML = `<span class="ht-pill">TABLE-DRIVEN</span><span class="ht-pill b">"${fr.s}"</span><span class="ht-pill g">${fr.q === 'dead' ? 'dead' : 'S' + fr.q}</span>`;
      } else if (fr.kind === 'hard') {
        const blocks = [['S0:', 'if next() ≠ a → error', 'goto S1'], ['S1:', 'if end → ACCEPT', 'b → goto S1 · c → goto S2 · else error'], ['S2:', 'if next() = d → goto S1', 'else error']];
        const visited = new Set(fr.h.trace);
        blocks.forEach(([l, a, b], k) => { const y = 40 + k * 110, c = visited.has('S' + k) ? GREEN : SLATE; box(ctx, 80, y, 520, 90, c, '', '', th, 0.1); plot.label(ctx, l, 100, y + 30, { size: 17, weight: 800, mono: true, color: th.text }); plot.label(ctx, a, 160, y + 30, { size: 15, mono: true, color: th.text }); plot.label(ctx, b, 160, y + 62, { size: 15, mono: true, color: th.text }); });
        plot.label(ctx, 'trace', 680, 60, { size: 13, color: th.muted });
        fr.h.trace.forEach((z, k) => plot.label(ctx, z, 680 + (k % 4) * 70, 100 + Math.floor(k / 4) * 36, { size: 16, weight: 800, mono: true, color: z === 'error' ? RED : th.text }));
        plot.label(ctx, fr.h.ok ? 'ACCEPT' : 'REJECT', 760, 330, { size: 26, weight: 800, align: 'center', color: fr.h.ok ? GREEN : RED });
        head.innerHTML = `<span class="ht-pill">HARD-CODED</span><span class="ht-pill b">"${fr.s}"</span><span class="ht-pill g">${fr.h.ok ? 'accept' : 'reject'}</span>`;
      } else if (fr.kind === 'count') {
        const mx = Math.max(...fr.counts), bw = Math.min(90, 760 / fr.counts.length - 10);
        fr.counts.forEach((c, k) => { const x = 120 + k * (bw + 10), h = (c / mx) * 300; ctx.save(); ctx.fillStyle = VCS.rgba(BLUE, 0.55); ctx.fillRect(x, 370 - h, bw, h); ctx.restore(); plot.label(ctx, String(c), x + bw / 2, 362 - h, { size: 15, weight: 800, align: 'center', color: th.text }); plot.label(ctx, 'len ' + (k + 1), x + bw / 2, 395, { size: 12, align: 'center', color: th.muted }); });
        head.innerHTML = `<span class="ht-pill">COUNTS</span><span class="ht-pill b">≤ ${maxL}</span><span class="ht-pill g">${D.countAccepted(maxL)} strings</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'input string', 0, INPUTS.length - 1, 1, inp, v => { inp = Math.round(v); kit.setFrames(build(), true); }, v => '"' + INPUTS[Math.round(v)] + '"');
    kit.slider(ctrl, 'max length counted', 3, 10, 1, maxL, v => { maxL = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
