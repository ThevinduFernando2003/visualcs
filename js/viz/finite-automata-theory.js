/* VisualCS simulation — finite automata theory: DFAs running on your string, the product construction (∩/∪/−), table-filling minimisation round by round, the minimal DFA and distinguishing suffixes (all animated) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('finite-automata-theory', function (kit) {
    const F = VCS.fa, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Deterministic finite automata run, combined by the product construction and minimised by table filling');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    let w = '1001', op = 'and', P, Mn;
    const ring = (M, cx, cy, rx, ry, rot = -Math.PI / 2) => Object.fromEntries(M.states.map((s, k) => [s, [cx + rx * Math.cos(rot + 2 * Math.PI * k / M.states.length), cy + ry * Math.sin(rot + 2 * Math.PI * k / M.states.length)]]));
    function dfa(ctx, M, pos, o = {}) {
      const th = plot.theme(), r = o.r || 20;
      // group parallel edges
      const edges = {}; M.states.forEach(s => M.alpha.forEach(a => { const k = s + '>' + M.delta[s][a]; (edges[k] = edges[k] || []).push(a); }));
      Object.entries(edges).forEach(([k, syms]) => {
        const [s, t2] = k.split('>'), [x1, y1] = pos[s], [x2, y2] = pos[t2], on = o.hlEdge && o.hlEdge(s, t2), back = edges[t2 + '>' + s] && s !== t2;
        plot.arrow(ctx, x1, y1, x2, y2, on ? RED : VCS.rgba(th.text, 0.55), { r1: r, r2: r + 2, bend: back ? 0.22 : 0, label: syms.join(','), lcolor: on ? RED : th.muted, w: on ? 2.6 : 1.3, loopDir: y1 < (o.cy || 200) ? 'up' : 'down', size: 11 });
      });
      ctx.save(); const [sx, sy] = pos[M.start]; plot.arrow(ctx, sx - r - 26, sy, sx - r, sy, th.text, { w: 1.6 }); ctx.restore();
      M.states.forEach(s => { const [x, y] = pos[s], cur = o.cur === s, acc = M.accept.has(s); ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = th.surface; ctx.fill(); ctx.fillStyle = VCS.rgba(cur ? (o.curCol || AMBER) : o.col ? o.col(s) : BLUE, cur ? 0.45 : 0.14); ctx.fill(); ctx.strokeStyle = cur ? (o.curCol || AMBER) : o.col ? o.col(s) : BLUE; ctx.lineWidth = 2; ctx.stroke(); if (acc) { ctx.beginPath(); ctx.arc(x, y, r - 4, 0, 7); ctx.stroke(); } ctx.restore(); plot.label(ctx, s, x, y + 4, { size: s.length > 2 ? 10 : 12, weight: 800, align: 'center', mono: true }); });
    }
    function build() {
      P = F.product(F.EVEN0, F.END01, op); Mn = F.minimise(F.RED);
      return [
        { s: 0, ph: 'run', t: `Three DFAs read “${w}”`, x: 'Each machine remembers only its current state. Highlighted: the state after the symbols read so far. Double circles are accepting states.' },
        { s: 1, ph: 'prod', t: `Product: even 0s ${op === 'and' ? '∩' : op === 'or' ? '∪' : '−'} ends in 01 (${P.states.length} pair states)`, x: 'Each product state is a pair (state of machine 1, state of machine 2). Both machines move together; which pairs accept depends only on the operation.' },
        { s: 2, ph: 'base', t: 'Table filling — base: accepting vs non-accepting', x: 'A redundant 6-state DFA for “binary number divisible by 3”. Pairs where exactly one state accepts are distinguishable by the empty string: mark them.' },
        { s: 3, ph: 'rounds', t: `Table filling — ${Mn.rounds.length - 1} propagation round${Mn.rounds.length > 2 ? 's' : ''}`, x: 'Mark (p, q) if some symbol takes them to an already-marked pair. Repeat until nothing changes; unmarked pairs are equivalent.' },
        { s: 4, ph: 'min', t: `Minimal DFA: 6 → ${Mn.min.states.length} states`, x: 'Merging the equivalent pairs (a,d), (b,e), (c,f) leaves three states — the three remainders mod 3.' },
        { s: 5, ph: 'dist', t: 'Distinguishable strings (Myhill–Nerode)', x: 'Short strings grouped by the state they reach. Strings in different groups are distinguishable by a suffix; three groups ⇒ at least three states in any DFA.', end: true }
      ];
    }
    function draw(i, fr, t) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill">input “${w}”</span><span class="ht-pill b">product ${P.states.length} states</span><span class="ht-pill g">minimal ${Mn.min.states.length} states</span><span class="ht-pill">${Mn.rounds.length} marking rounds</span>`;
      if (fr.ph === 'run') {
        const k = Math.min(w.length, Math.floor(t * (w.length + 1)));
        [[F.EVEN0, 'even number of 0s', 120], [F.END01, 'ends in 01', 470], [F.MOD3, 'divisible by 3', 820]].forEach(([M, nm, cx]) => {
          const pos = M.states.length === 2 ? { [M.states[0]]: [cx - 60, 210], [M.states[1]]: [cx + 60, 210] } : ring(M, cx, 220, 90, 80);
          const R = F.run(M, w.slice(0, k)), cur = R.path[R.path.length - 1];
          plot.label(ctx, nm, cx, 70, { size: 13, weight: 800, align: 'center', color: PURPLE });
          dfa(ctx, M, pos, { cur, curCol: k === w.length ? (M.accept.has(cur) ? GREEN : RED) : AMBER, hlEdge: (s, t2) => k > 0 && R.path[k - 1] === s && R.path[k] === t2, cy: 220 });
          plot.label(ctx, R.path.join('→'), cx, 360, { size: 11, mono: true, align: 'center', color: th.muted });
          if (k === w.length) plot.label(ctx, M.accept.has(cur) ? 'ACCEPT' : 'REJECT', cx, 385, { size: 13, weight: 800, align: 'center', color: M.accept.has(cur) ? GREEN : RED });
        });
        w.split('').forEach((ch, j) => { ctx.fillStyle = VCS.rgba(j < k ? AMBER : GREY, j < k ? 0.35 : 0.12); ctx.fillRect(400 + j * 30, 14, 26, 26); plot.label(ctx, ch, 413 + j * 30, 32, { size: 14, weight: 800, mono: true, align: 'center' }); });
        calc.textContent = k < w.length ? `read ${k} of ${w.length} symbols` : `${w} = ${parseInt(w || '0', 2)} in decimal`;
        return;
      }
      if (fr.ph === 'prod') {
        const pos = {}; P.states.forEach(s => { const a = ['E', 'O'].indexOf(s[0]), b = ['A', 'B', 'C'].indexOf(s[1]); pos[s] = [220 + b * 280, 110 + a * 170]; });
        const k = Math.ceil(t * P.states.length), sub = { ...P, states: P.states.slice(0, k) };
        const R = F.run(P, w);
        dfa(ctx, sub, pos, { r: 24, col: s => (P.accept.has(s) ? GREEN : BLUE), cy: 200, hlEdge: (s, t2) => R.path.some((q, j) => j && R.path[j - 1] === s && q === t2) });
        plot.label(ctx, 'machine 1: E = even 0s, O = odd', 30, 370, { size: 11, color: th.muted }); plot.label(ctx, 'machine 2: A = start, B = seen 0, C = seen 01', 330, 370, { size: 11, color: th.muted });
        calc.textContent = `accepting pairs (${op}): ${[...P.accept].join(', ')} · “${w}” follows ${R.path.join(' → ')} → ${R.accept ? 'accept' : 'reject'}`;
        return;
      }
      const S = F.RED.states;
      if (fr.ph === 'base' || fr.ph === 'rounds') {
        const x0 = 520, y0 = 40, c = 64, showRound = fr.ph === 'base' ? 0 : Math.min(Mn.rounds.length - 1, Math.floor(t * Mn.rounds.length));
        dfa(ctx, F.RED, ring(F.RED, 230, 210, 160, 150), { r: 20, cy: 210 });
        for (let i2 = 1; i2 < S.length; i2++) { plot.label(ctx, S[i2], x0 - 14, y0 + i2 * c - c / 2 + 5, { size: 13, weight: 800, align: 'right', mono: true }); for (let j = 0; j < i2; j++) {
          const k = Mn.key(S[i2], S[j]), m = Mn.mark[k], x = x0 + j * c, y = y0 + (i2 - 1) * c, shown = m && (m.round < showRound || (m.round === showRound && (fr.ph === 'base' ? t > 0.3 : true)));
          ctx.strokeStyle = th.axis; ctx.strokeRect(x, y, c, c);
          if (shown) { ctx.fillStyle = VCS.rgba(m.round === 0 ? RED : AMBER, m.round === showRound ? 0.5 : 0.25); ctx.fillRect(x + 1, y + 1, c - 2, c - 2); plot.label(ctx, '×' + (m.round ? m.round : ''), x + c / 2, y + c / 2 + 6, { size: 16, weight: 800, align: 'center' }); }
          else if (fr.ph === 'rounds' && showRound === Mn.rounds.length - 1 && !m) { ctx.fillStyle = VCS.rgba(GREEN, 0.3); ctx.fillRect(x + 1, y + 1, c - 2, c - 2); plot.label(ctx, '≡', x + c / 2, y + c / 2 + 6, { size: 18, weight: 800, align: 'center', color: GREEN }); }
        } }
        S.slice(0, -1).forEach((s, j) => plot.label(ctx, s, x0 + j * c + c / 2, y0 + (S.length - 1) * c + 20, { size: 13, weight: 800, align: 'center', mono: true }));
        const cur = Mn.rounds[showRound] || []; calc.textContent = fr.ph === 'base' ? `round 0 marks ${cur.length} pairs: ${cur.join(' ')}` : `round ${showRound}: ${cur.map(k => `${k} (${Mn.mark[k].why})`).join('; ') || 'nothing new — stop'}`;
        return;
      }
      if (fr.ph === 'min') {
        dfa(ctx, F.RED, ring(F.RED, 230, 210, 150, 140), { r: 18, col: s => [BLUE, PURPLE, AMBER][Mn.cls.findIndex(c => c.includes(s))], cy: 210 });
        if (t > 0.35) { const pos = ring(Mn.min, 740, 210, 130, 120); dfa(ctx, Mn.min, pos, { r: 26, col: s => [BLUE, PURPLE, AMBER][Mn.cls.findIndex(c => c.join('') === s)], cy: 210 }); plot.arrow(ctx, 420, 210, 520, 210, GREEN, { w: 3, label: 'merge' }); }
        calc.textContent = `classes ${Mn.cls.map(c => `{${c.join(', ')}}`).join(' ')} — remainder 0: ad, remainder 1: be, remainder 2: cf`;
        return;
      }
      const cl = F.classes(F.MOD3, 3), groups = Object.entries(cl);
      groups.forEach(([q, ws], k) => { const x = 40 + k * 320; ctx.fillStyle = VCS.rgba([BLUE, PURPLE, AMBER][k], 0.1); ctx.fillRect(x, 30, 290, 230); plot.label(ctx, `reach ${q} (remainder ${q[1]})`, x + 10, 52, { size: 13, weight: 800, color: [BLUE, PURPLE, AMBER][k] }); ws.slice(0, Math.ceil(t * ws.length)).forEach((s, j) => plot.label(ctx, s, x + 20 + (j % 4) * 66, 84 + Math.floor(j / 4) * 26, { size: 13, mono: true, weight: 700 })); });
      const pairs = [['ε', '1'], ['1', '10'], ['ε', '10']];
      pairs.forEach(([x, y], k) => { const a = F.run(F.MOD3, x === 'ε' ? '' : x).path.pop(), b = F.run(F.MOD3, y).path.pop(), z = F.distinguish(F.MOD3, a, b); plot.label(ctx, `“${x}” vs “${y}”: suffix z = “${z || 'ε'}” → ${x === 'ε' ? '' : x}${z} ${F.run(F.MOD3, (x === 'ε' ? '' : x) + z).accept ? '∈' : '∉'} L, ${y}${z} ${F.run(F.MOD3, y + z).accept ? '∈' : '∉'} L`, 40, 300 + k * 28, { size: 13, mono: true, weight: 700 }); });
      calc.textContent = 'three pairwise-distinguishable strings ⇒ every DFA for this language needs at least 3 states — and the minimal DFA has exactly 3';
    }
    function render(i, fr, o) { plot.animate(C, o && o.animate, fr.ph === 'run' ? 1700 : 1400, tt => draw(i, fr, tt)); }
    ['and', 'or', 'minus'].forEach(o => { const b = kit.h('button', { class: 'btn btn-sm', type: 'button' }, o === 'and' ? 'product ∩' : o === 'or' ? 'product ∪' : 'product −'); b.addEventListener('click', () => { op = o; kit.setFrames(build(), true); }); ctrl.appendChild(b); });
    ctrl.appendChild(kit.h('span', { class: 'sim-cap' }, 'binary string'));
    const inp = kit.h('input', { type: 'text', value: w, style: 'width:9rem', 'aria-label': 'Binary string' }); ctrl.appendChild(inp);
    inp.addEventListener('change', () => { const v = inp.value.replace(/[^01]/g, '').slice(0, 14); w = v || '1001'; inp.value = w; kit.setFrames(build(), true); });
    return { frames: build(), render };
  });
})();
