/* VisualCS simulation — design and specification coverage: a call graph, coupling du-pairs across a call, a call sequence checked step by step against the FileADT sequencing constraints (slider: sequence), a door FSM with its transitions and edge pairs, and ATM use-case scenarios enumerated with bounded loops (slider: loop bound), from VCS.qe */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('design-spec-coverage', function (kit) {
    const Q = VCS.qe, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Design, specification and use-case coverage');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    const SEQS = [['open', 'write', 'close'], ['open', 'close'], ['write', 'open', 'close'], ['open', 'write', 'close', 'write'], ['open', 'write', 'close', 'open', 'write', 'close']];
    const ATMPOS = { 1: [70, 120], 2: [200, 120], 3: [330, 120], 4: [460, 220], 5: [590, 220], 6: [720, 220], 7: [850, 220], 8: [460, 360] };
    let si = 1, kb = 1;
    const box = (ctx, x, y, w, h, c, t, s, th, a = 0.12) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, a); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h); ctx.restore(); plot.label(ctx, t, x + w / 2, y + (s ? h / 2 - 2 : h / 2 + 5), { size: 13, weight: 800, align: 'center', color: th.text }); if (s) plot.label(ctx, s, x + w / 2, y + h / 2 + 16, { size: 11, align: 'center', color: th.muted }); };
    function build() {
      const f = [];
      f.push({ s: 0, kind: 'cg', t: 'Call graph: node coverage calls every unit; edge coverage exercises every call (main → Root, main → print, Root → sqrt)', x: 'OO call coverage repeats this for an object of each class in the hierarchy.' });
      f.push({ s: 1, kind: 'couple', t: 'Coupling du-pairs: last-defs X, Y, Z → first-uses A, B, C; Result → ok; shared Root1, Root2 → print = 6 pairs', x: 'All-coupling-defs, -uses and -du-paths mirror the data-flow criteria.' });
      const seq = SEQS[si];
      for (let k = 1; k <= seq.length; k++) { const v = Q.seqCheck(seq.slice(0, k)); f.push({ s: 2, kind: 'seq', seq, k, v, t: `${seq.slice(0, k).join(' → ')}: ${v.length ? 'violates ' + v.map(r => `rule ${r} (${Q.SEQ_RULES[r - 1]})`).join(', ') : 'no violation yet'}`, x: 'Static check: search the client CFG for such paths; dynamic: run tests that try them.' }); }
      const FE = [['open', 1, 2], ['close', 2, 1], ['lock', 1, 3], ['unlock', 3, 1]];
      FE.forEach((e, k) => f.push({ s: 3, kind: 'fsm', FE, k, t: `FSM transition ${k + 1}/4: ${e[0]} (${['Closed', 'Open', 'Locked'][e[1] - 1]} → ${['Closed', 'Open', 'Locked'][e[2] - 1]})`, x: 'Edge coverage: 4 transitions · edge-pair coverage: 6 pairs · prime paths: 6.' }));
      const sc = Q.scenarios(Q.ATM, 1, 8, kb);
      sc.slice(0, 8).forEach((p, k) => f.push({ s: 4, kind: 'atm', p, k, n: sc.length, t: `Scenario ${k + 1}/${sc.length}: ${p.map(m => Q.ATM.names[m - 1]).join(' → ')}`, x: `Each loop (PIN retry, amount retry) taken at most ${kb} time${kb === 1 ? '' : 's'}.` }));
      f.push({ s: 5, kind: 'sum', n: sc.length, t: `Use-case graphs are small with few loops, so complete path coverage is feasible: ${sc.length} scenarios with loops ≤ ${kb}`, x: 'Each scenario becomes an acceptance test.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'cg') {
        const N = { main: [200, 120], Root: [480, 120], print: [480, 300], sqrt: [760, 120] };
        [['main', 'Root'], ['main', 'print'], ['Root', 'sqrt']].forEach(([a, b]) => plot.arrow(ctx, N[a][0] + 70, N[a][1] + (b === 'print' ? 30 : 0), N[b][0] - 70, N[b][1], PURPLE, { w: 3 }));
        Object.entries(N).forEach(([n, [x, y]]) => box(ctx, x - 70, y - 30, 140, 60, BLUE, n + '()', '', th));
        plot.label(ctx, 'NC: 4 units · EC: 3 calls', 500, 400, { size: 14, weight: 800, align: 'center', color: th.text });
        head.innerHTML = '<span class="ht-pill">CALL GRAPH</span><span class="ht-pill b">4 units</span><span class="ht-pill g">3 calls</span>';
      } else if (fr.kind === 'couple') {
        box(ctx, 40, 50, 380, 300, BLUE, '', '', th, 0.06); box(ctx, 580, 50, 380, 300, PURPLE, '', '', th, 0.06);
        plot.label(ctx, 'caller main()', 230, 80, { size: 14, weight: 800, align: 'center', color: BLUE }); plot.label(ctx, 'callee Root(A, B, C)', 770, 80, { size: 14, weight: 800, align: 'center', color: PURPLE });
        [['X = 10', 'first use of A'], ['Y = 9', 'first use of B'], ['Z = 12', 'first use of C']].forEach(([l, r], k) => { plot.label(ctx, l + '  (last-def)', 70, 130 + k * 40, { size: 13, color: th.text }); plot.label(ctx, r, 610, 130 + k * 40, { size: 13, color: th.text }); plot.arrow(ctx, 300, 125 + k * 40, 600, 125 + k * 40, GREEN, { w: 2 }); });
        plot.label(ctx, 'if (ok) … (first use)', 70, 270, { size: 13, color: th.text }); plot.label(ctx, 'return Result (last-def)', 610, 270, { size: 13, color: th.text }); plot.arrow(ctx, 600, 265, 300, 265, AMBER, { w: 2 });
        plot.label(ctx, 'print(Root1, Root2)', 70, 320, { size: 13, color: th.text }); plot.label(ctx, 'Root1 = …; Root2 = … (shared)', 610, 320, { size: 13, color: th.text }); plot.arrow(ctx, 600, 315, 300, 315, AMBER, { w: 2 });
        head.innerHTML = '<span class="ht-pill">COUPLING</span><span class="ht-pill b">last-def → first-use</span><span class="ht-pill g">6 pairs</span>';
      } else if (fr.kind === 'seq') {
        fr.seq.forEach((op, k) => { const on = k < fr.k, x = 500 - fr.seq.length * 70 + k * 140; box(ctx, x, 70, 120, 60, on ? (k === fr.k - 1 && fr.v.length ? RED : GREEN) : SLATE, op + '()', '', th, on ? 0.3 : 0.06); if (k) plot.arrow(ctx, x - 18, 100, x - 2, 100, th.muted, { w: 2 }); });
        Q.SEQ_RULES.forEach((r, k) => { const bad = fr.v.includes(k + 1); plot.label(ctx, `${bad ? '✗' : '✓'} ${k + 1}. ${r}`, 200, 200 + k * 40, { size: 15, weight: bad ? 800 : 400, color: bad ? RED : GREEN }); });
        head.innerHTML = `<span class="ht-pill">SEQUENCING</span><span class="ht-pill b">step ${fr.k}/${fr.seq.length}</span><span class="ht-pill g">${fr.v.length ? 'violation' : 'ok'}</span>`;
      } else if (fr.kind === 'fsm') {
        const S = { 1: [500, 220, 'Closed'], 2: [220, 220, 'Open'], 3: [780, 220, 'Locked'] };
        fr.FE.forEach(([n, a, b], k) => { const [x1, y1] = S[a], [x2, y2] = S[b], off = a < b ? -30 : 30, on = k === fr.k, dir = x2 > x1 ? 1 : -1; plot.arrow(ctx, x1 + dir * 60, y1 + off, x2 - dir * 60, y2 + off, on ? PURPLE : SLATE, { w: on ? 4 : 2 }); plot.label(ctx, n, (x1 + x2) / 2, y1 + off + (off < 0 ? -10 : 22), { size: 13, weight: on ? 800 : 400, align: 'center', color: on ? PURPLE : th.muted }); });
        Object.values(S).forEach(([x, y, n]) => { plot.circle(ctx, x, y, 55, BLUE, { fill: VCS.rgba(BLUE, 0.12), lw: n === 'Closed' ? 4 : 2 }); plot.label(ctx, n, x, y + 5, { size: 15, weight: 800, align: 'center', color: th.text }); });
        plot.label(ctx, 'edge pairs: open·close, close·open, close·lock, lock·unlock, unlock·open, unlock·lock', 500, 380, { size: 12, align: 'center', color: th.muted });
        head.innerHTML = `<span class="ht-pill">FSM</span><span class="ht-pill b">${fr.FE[fr.k][0]}</span><span class="ht-pill g">${fr.k + 1}/4</span>`;
      } else if (fr.kind === 'atm' || fr.kind === 'sum') {
        const onE = new Set(); if (fr.p) for (let k = 1; k < fr.p.length; k++) onE.add(fr.p[k - 1] + '>' + fr.p[k]);
        Q.ATM.E.forEach(([a, b]) => { const [x1, y1] = ATMPOS[a], [x2, y2] = ATMPOS[b], back = b < a, hit = onE.has(a + '>' + b); if (back) { const my = Math.min(y1, y2) - 60; plot.line(ctx, [[x1, y1 - 24], [x1, my], [x2, my]], hit ? GREEN : SLATE, hit ? 3.5 : 1.8); plot.arrow(ctx, x2, my, x2, y2 - 26, hit ? GREEN : SLATE, { w: hit ? 3.5 : 1.8 }); } else { const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy); plot.arrow(ctx, x1 + dx / L * 52, y1 + dy / L * 26, x2 - dx / L * 52, y2 - dy / L * 26, hit ? GREEN : SLATE, { w: hit ? 3.5 : 1.8 }); } });
        Q.ATM.N.forEach(m => { const [x, y] = ATMPOS[m], on = fr.p && fr.p.includes(m), dec = m === 3 || m === 5; ctx.save(); ctx.fillStyle = VCS.rgba(on ? GREEN : dec ? AMBER : BLUE, on ? 0.35 : 0.12); ctx.strokeStyle = dec ? AMBER : BLUE; ctx.lineWidth = 2; ctx.fillRect(x - 55, y - 24, 110, 48); ctx.strokeRect(x - 55, y - 24, 110, 48); ctx.restore(); plot.label(ctx, Q.ATM.names[m - 1], x, y + 5, { size: 11, weight: 800, align: 'center', color: th.text }); });
        head.innerHTML = fr.kind === 'atm' ? `<span class="ht-pill">SCENARIO</span><span class="ht-pill b">${fr.k + 1}/${fr.n}</span><span class="ht-pill g">loops ≤ ${kb}</span>` : `<span class="ht-pill">USE CASE</span><span class="ht-pill b">${fr.n} scenarios</span><span class="ht-pill g">CPC feasible</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'call sequence', 0, SEQS.length - 1, 1, si, v => { si = Math.round(v); kit.setFrames(build(), true); }, v => SEQS[Math.round(v)].join('→'));
    kit.slider(ctrl, 'loop bound', 0, 2, 1, kb, v => { kb = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
