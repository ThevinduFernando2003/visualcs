/* VisualCS simulation — lexical analysis: Thompson NFA built piece by piece, NFA run with live state sets, subset construction table + DFA, DFA run, Moore minimisation and a maximal-munch scanner (all animated) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('lexical-analysis', function (kit) {
    const X = VCS.lex, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Regular expression to NFA to DFA, minimisation and scanning with maximal munch');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    const TOKC = { KEYWORD: PURPLE, ID: BLUE, INT: GREEN, ASSIGN: AMBER, RELOP: RED, OP: '#0891b2', SEMI: '#db2777', LPAREN: GREY, RPAREN: GREY, WS: '#cbd5e1', ERROR: RED };
    let pre = 'abb', re = X.PRESETS.abb.re, input = X.PRESETS.abb.input, src = X.SOURCE;
    let N, D, Mn, NR, DR, toks, NL, DL;
    function nfaLayout(N) {
      const out = N.edges.map(() => false), state = new Array(N.n).fill(0);
      (function dfs(u) { state[u] = 1; N.edges.forEach((e, k) => { if (e.f !== u) return; if (state[e.to] === 1) out[k] = true; else if (!state[e.to]) dfs(e.to); }); state[u] = 2; })(N.start);
      const rank = new Array(N.n).fill(0); for (let it = 0; it < N.n; it++) N.edges.forEach((e, k) => { if (!out[k]) rank[e.to] = Math.max(rank[e.to], rank[e.f] + 1); });
      const mx = Math.max(...rank), groups = {}; rank.forEach((r, s) => (groups[r] = groups[r] || []).push(s));
      const pos = []; Object.entries(groups).forEach(([r, g]) => g.forEach((s, k) => { pos[s] = { x: 40 + (+r) * (920 / Math.max(1, mx)), y: 230 + (k - (g.length - 1) / 2) * 80 }; }));
      return { pos, back: out, rank };
    }
    function dfaLayout(Dd, box) {
      const by = Object.fromEntries(Dd.states.map(s => [s.name, s])), depth = { [Dd.start]: 0 }, q = [Dd.start];
      while (q.length) { const u = q.shift(); Dd.sig.forEach(a => { const v = by[u].trans[a]; if (v && depth[v] == null) { depth[v] = depth[u] + 1; q.push(v); } }); }
      const mx = Math.max(...Object.values(depth)), groups = {}; Dd.states.forEach(s => (groups[depth[s.name] ?? mx + 1] = groups[depth[s.name] ?? mx + 1] || []).push(s.name));
      const pos = {}, cols = Object.keys(groups).length; Object.entries(groups).forEach(([d, g]) => g.forEach((s, k) => { pos[s] = { x: box.x + 30 + (+d) * ((box.w - 60) / Math.max(1, cols - 1)), y: box.y + box.h / 2 + (k - (g.length - 1) / 2) * 90 }; }));
      return pos;
    }
    function compute() {
      N = X.thompson(re); D = X.subset(N); Mn = X.minimise(D); NR = X.runNFA(N, input); DR = X.runDFA(D, input); toks = X.scanner().scan(src); NL = nfaLayout(N);
    }
    function build() {
      compute();
      return [
        { s: 0, ph: 'nfa', t: `Thompson’s construction for ${re}`, x: 'Each symbol becomes a two-state fragment; union, concatenation and star glue fragments with ε-edges (dashed). The NFA grows in exactly the order the construction builds it.' },
        { s: 1, ph: 'nfarun', t: `Running the NFA on “${input}”`, x: 'An NFA can be in many states at once. Amber states are the ε-closed set after each character; the string is accepted if the final set contains the accept state (double circle).' },
        { s: 2, ph: 'subset', t: `Subset construction: ${D.states.length} DFA states`, x: 'Each DFA state is one of the sets the NFA could be in. Starting from ε-closure({0}), compute move + ε-closure for every symbol; a new set becomes a new DFA state.' },
        { s: 3, ph: 'dfarun', t: `Running the DFA on “${input}”: one state at a time`, x: 'Determinism: exactly one transition per character, so matching is a table lookup per symbol — linear time.' },
        { s: 4, ph: 'min', t: `Minimisation: ${D.states.length} → ${Mn.dfa.states.length} states`, x: 'Start with two groups (accepting vs not). Split any group whose members move to different groups on some symbol; repeat until stable. Same-colour states are indistinguishable and merge.' },
        { s: 5, ph: 'scan', t: 'Scanner: maximal munch over a line of code', x: 'From each position, every token pattern runs in parallel. The scanner keeps going while any pattern is alive, remembers the last accepting position, and emits the longest match (earlier rule on ties).', end: true }
      ];
    }
    function drawNFA(ctx, upto, active) {
      const th = plot.theme(), R = 17, P = NL.pos;
      const vis = new Set([N.start]); N.edges.slice(0, upto).forEach(e => { vis.add(e.f); vis.add(e.to); });
      N.edges.slice(0, upto).forEach((e, k) => {
        const a = P[e.f], b = P[e.to], span = Math.abs(NL.rank[e.to] - NL.rank[e.f]), bend = NL.back[k] ? (b.x < a.x ? 0.3 : -0.3) : span > 1 && Math.abs(a.y - b.y) < 1 ? 0.25 : 0;
        plot.arrow(ctx, a.x, a.y, b.x, b.y, e.sym ? BLUE : GREY, { r1: R, r2: R, bend, label: e.sym || 'ε', lcolor: e.sym ? BLUE : th.muted, w: e.sym ? 2.4 : 1.4, dash: e.sym ? null : [4, 3] });
      });
      for (let s = 0; s < N.n; s++) {
        if (!vis.has(s)) continue; const p = P[s], on = active && active.includes(s);
        plot.circle(ctx, p.x, p.y, R, on ? AMBER : th.text, { fill: on ? VCS.rgba(AMBER, 0.45) : th.surface, lw: on ? 3 : 1.6 });
        if (s === N.accept) plot.circle(ctx, p.x, p.y, R - 4, on ? AMBER : th.text, { lw: 1.4 });
        plot.label(ctx, String(s), p.x, p.y + 4.5, { size: 12, weight: 800, align: 'center', mono: true });
      }
      const s0 = P[N.start]; plot.arrow(ctx, s0.x - 40, s0.y, s0.x, s0.y, th.text, { r2: R, w: 1.8 });
    }
    function drawDFA(ctx, Dd, box, o = {}) {
      const th = plot.theme(), P = dfaLayout(Dd, box), by = Object.fromEntries(Dd.states.map(s => [s.name, s])), R = o.R || 22, show = o.show || (() => true);
      const pairs = {}; Dd.states.forEach(s => { if (!show(s.name)) return; Dd.sig.forEach(a => { const v = s.trans[a]; if (v && show(v)) { const k = s.name + '>' + v; (pairs[k] = pairs[k] || []).push(a); } }); });
      Object.entries(pairs).forEach(([k, syms]) => {
        const [u, v] = k.split('>'), a = P[u], b = P[v], rev = pairs[v + '>' + u] && u !== v, hot = o.edgeHot && o.edgeHot(u, v);
        plot.arrow(ctx, a.x, a.y, b.x, b.y, hot ? AMBER : PURPLE, { r1: R, r2: R, bend: b.x < a.x - 1 ? 0.32 : rev ? 0.18 : Math.abs(a.y - b.y) < 1 && Math.abs(a.x - b.x) > (box.w - 60) / 2.5 ? 0.22 : 0, label: syms.join(','), w: hot ? 3.4 : 2, loopDir: b.y > box.y + box.h / 2 + 1 ? 'down' : 'up' });
      });
      Dd.states.forEach(s => {
        if (!show(s.name)) return; const p = P[s.name], fillC = o.fill ? o.fill(s.name) : null, on = o.active === s.name;
        plot.circle(ctx, p.x, p.y, R, on ? AMBER : th.text, { fill: on ? VCS.rgba(AMBER, 0.5) : fillC || th.surface, lw: on ? 3.2 : 1.8 });
        if (s.accept) plot.circle(ctx, p.x, p.y, R - 5, th.text, { lw: 1.4 });
        plot.label(ctx, s.name, p.x, p.y + 5, { size: s.name.length > 2 ? 11 : 14, weight: 800, align: 'center', mono: true });
      });
      const s0 = P[Dd.start]; if (show(Dd.start)) plot.arrow(ctx, s0.x - 46, s0.y, s0.x, s0.y, th.text, { r2: R, w: 1.8 });
      return P;
    }
    function tape(ctx, str, pos, x0, y0, color) {
      const th = plot.theme(); [...str].forEach((ch, k) => { const on = k === pos - 1, done = k < pos; ctx.fillStyle = on ? VCS.rgba(color, 0.35) : done ? VCS.rgba(color, 0.12) : th.surface; ctx.fillRect(x0 + k * 32, y0, 30, 30); ctx.strokeStyle = th.axis; ctx.strokeRect(x0 + k * 32, y0, 30, 30); plot.label(ctx, ch === ' ' ? '␣' : ch, x0 + k * 32 + 15, y0 + 21, { size: 15, weight: 800, align: 'center', mono: true }); });
    }
    const setStr = s => '{' + s.join(',') + '}';
    function draw(i, fr, t) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill">regex ${re}</span><span class="ht-pill b">NFA ${N.n} states</span><span class="ht-pill">DFA ${D.states.length} → minimal ${Mn.dfa.states.length}</span><span class="ht-pill ${DR.accept ? 'g' : ''}">“${input}”: ${DR.accept ? 'accepted' : 'rejected'}</span>`;
      if (fr.ph === 'nfa') {
        const k = Math.max(1, Math.ceil(t * N.steps.length)), upto = N.steps[k - 1].e;
        drawNFA(ctx, upto, null);
        N.steps.slice(0, k).forEach((s, j) => { if (j >= k - 6) plot.label(ctx, `${j + 1}. ${s.what}`, 20 + (j - Math.max(0, k - 6)) * 160, 30, { size: 12, weight: 800, color: j === k - 1 ? BLUE : th.muted }); });
        calc.textContent = `${N.n} states, ${N.edges.length} edges (${N.edges.filter(e => !e.sym).length} ε). Thompson NFAs have one start and one accept state, at most 2 edges out of any state, and at most 2·(symbols + operators) states.`;
        return;
      }
      if (fr.ph === 'nfarun') {
        const j = Math.min(NR.trace.length - 1, Math.floor(t * NR.trace.length)), cur = NR.trace[j];
        drawNFA(ctx, N.edges.length, cur.set);
        tape(ctx, input, j, 20, 14, AMBER);
        plot.label(ctx, `after “${input.slice(0, j)}”: ${setStr(cur.set)}`, 40 + input.length * 32, 35, { size: 13, mono: true, weight: 800, color: AMBER });
        const fin = j === NR.trace.length - 1;
        calc.textContent = fin ? `final set ${setStr(cur.set)} ${cur.set.includes(N.accept) ? 'contains' : 'does not contain'} accept state ${N.accept} → ${NR.accept ? 'ACCEPT' : 'REJECT'}` : `step ${j}: ε-closure(move(previous set, ‘${cur.ch || '·'}’)) = ${setStr(cur.set)}`;
        return;
      }
      if (fr.ph === 'subset') {
        const nRows = Math.max(1, Math.ceil(t * D.states.length)), shownNames = new Set(D.states.slice(0, nRows).map(s => s.name));
        const x0 = 20, y0 = 30, cw = [40, 190, ...D.sig.map(() => 50)];
        plot.label(ctx, 'DFA', x0, y0, { size: 12, weight: 800, color: th.muted }); plot.label(ctx, 'NFA set', x0 + 40, y0, { size: 12, weight: 800, color: th.muted });
        D.sig.forEach((a, k) => plot.label(ctx, a, x0 + 240 + k * 50 + 15, y0, { size: 13, weight: 800, mono: true, color: th.muted }));
        D.states.slice(0, nRows).forEach((s, r) => {
          const y = y0 + 26 + r * 30; if (r === nRows - 1) { ctx.fillStyle = VCS.rgba(PURPLE, 0.12); ctx.fillRect(x0 - 4, y - 17, 240 + D.sig.length * 50, 26); }
          plot.label(ctx, s.name + (s.accept ? '*' : ''), x0, y, { size: 14, weight: 800, mono: true, color: PURPLE });
          plot.label(ctx, setStr(s.set), x0 + 40, y, { size: s.set.length > 9 ? 10 : 12, mono: true });
          D.sig.forEach((a, k) => plot.label(ctx, s.trans[a] || '∅', x0 + 240 + k * 50 + 15, y, { size: 13, mono: true, weight: 800, color: s.trans[a] ? th.text : th.muted }));
        });
        drawDFA(ctx, D, { x: 470, y: 20, w: 510, h: 340 }, { show: n => shownNames.has(n) });
        const s = D.states[nRows - 1];
        calc.textContent = `${s.name} = ${setStr(s.set)}: ` + D.sig.map(a => `move(${s.name}, ${a}) → ε-closure = ${s.trans[a] ? setStr(D.states.find(z => z.name === s.trans[a]).set) + ' = ' + s.trans[a] : '∅ (dead)'}`).join(' · ') + (s.accept ? ` · contains ${N.accept} → accepting` : '');
        return;
      }
      if (fr.ph === 'dfarun') {
        const j = Math.min(DR.path.length - 1, Math.floor(t * DR.path.length)), cur = DR.path[j], prev = j > 0 ? DR.path[j - 1] : null;
        drawDFA(ctx, D, { x: 60, y: 60, w: 880, h: 320 }, { active: cur, edgeHot: (u, v) => u === prev && v === cur });
        tape(ctx, input, j, 20, 10, PURPLE);
        plot.label(ctx, `state: ${cur || 'dead'}`, 40 + input.length * 32, 32, { size: 14, weight: 800, color: AMBER, mono: true });
        calc.textContent = `path ${DR.path.map(p => p || '∅').join(' → ')} · ${DR.accept ? 'ends in an accepting state: ACCEPT' : 'not accepting at the end: REJECT'}`;
        return;
      }
      if (fr.ph === 'min') {
        const rk = Math.min(Mn.rounds.length - 1, Math.floor(t * Mn.rounds.length)), part = Mn.rounds[rk], pal = [BLUE, RED, GREEN, AMBER, PURPLE, '#0891b2', '#db2777', '#65a30d'];
        drawDFA(ctx, D, { x: 20, y: 40, w: 520, h: 320 }, { fill: n => VCS.rgba(pal[part[n] % pal.length], 0.35), R: 20 });
        plot.label(ctx, `round ${rk}: ` + Object.values(Object.entries(part).reduce((acc, [n, g]) => { (acc[g] = acc[g] || []).push(n); return acc; }, {})).map(g => '{' + g.join(',') + '}').join(' '), 20, 24, { size: 13, mono: true, weight: 800 });
        if (rk === Mn.rounds.length - 1) { plot.line(ctx, [[560, 40], [560, 370]], th.axis, 1, [4, 4]); plot.label(ctx, 'minimal DFA', 580, 24, { size: 13, weight: 800, color: GREEN }); drawDFA(ctx, Mn.dfa, { x: 580, y: 40, w: 400, h: 320 }, { R: 22 }); }
        calc.textContent = rk === 0 ? 'round 0: split by accepting vs non-accepting' : `round ${rk}: states stay together only if, for every symbol, they move into the same group` + (rk === Mn.rounds.length - 1 ? ` — stable; merged groups: ${Mn.groups.filter(g => g.length > 1).map(g => g.join('+')).join(', ') || 'none (already minimal)'}` : '');
        return;
      }
      // scanner
      const total = toks.length, k = Math.min(total - 1, Math.floor(t * total)), tk = toks[k], x0 = 20, y0 = 30, cw = 38;
      [...src].forEach((ch, j) => {
        const owner = toks.find(q => j >= q.pos && j < q.end), oi = toks.indexOf(owner), col = TOKC[owner.tok];
        ctx.fillStyle = oi < k ? VCS.rgba(col, 0.25) : oi === k ? VCS.rgba(col, 0.45) : th.surface; ctx.fillRect(x0 + j * cw, y0, cw - 2, 36);
        ctx.strokeStyle = th.axis; ctx.strokeRect(x0 + j * cw, y0, cw - 2, 36); plot.label(ctx, ch === ' ' ? '␣' : ch, x0 + j * cw + cw / 2 - 1, y0 + 24, { size: 16, weight: 800, align: 'center', mono: true });
      });
      plot.line(ctx, [[x0 + tk.pos * cw, y0 + 42], [x0 + tk.end * cw - 2, y0 + 42]], TOKC[tk.tok], 4);
      const parts = X.TOKENS.map(q => q[0]), yT = 110;
      plot.label(ctx, 'patterns alive while reading this lexeme →', x0, yT - 8, { size: 12, weight: 800, color: th.muted });
      parts.forEach((p, r) => {
        plot.label(ctx, p, x0, yT + 14 + r * 22, { size: 12, weight: 800, mono: true, color: TOKC[p] });
        tk.steps.forEach((st, c) => { const alive = st.alive[r], acc = st.acc === r; ctx.fillStyle = acc ? VCS.rgba(GREEN, 0.8) : alive ? VCS.rgba(TOKC[p], 0.35) : VCS.rgba(GREY, 0.08); ctx.fillRect(x0 + 90 + c * 34, yT + 2 + r * 22, 30, 16); });
      });
      tk.steps.forEach((st, c) => plot.label(ctx, c === 0 ? 'start' : (src[st.j - 1] === ' ' ? '␣' : src[st.j - 1] || ''), x0 + 90 + c * 34 + 15, yT + 2 + parts.length * 22 + 14, { size: 11, mono: true, align: 'center', color: th.muted }));
      plot.label(ctx, 'green = pattern accepts here', x0 + 90, yT + parts.length * 22 + 36, { size: 11, weight: 800, color: GREEN });
      const out = toks.slice(0, k + 1).filter(q => q.tok !== 'WS'), xo = 520;
      plot.label(ctx, 'token stream', xo, yT - 8, { size: 12, weight: 800, color: th.muted });
      out.forEach((q, r) => { const col = TOKC[q.tok], cx = xo + (r % 3) * 155, cy = yT + 6 + Math.floor(r / 3) * 30; ctx.fillStyle = VCS.rgba(col, 0.18); ctx.fillRect(cx, cy, 148, 24); plot.label(ctx, `⟨${q.tok}, ${[...q.lex].join("‌")}⟩`, cx + 6, cy + 17, { size: 12, mono: true, weight: 800, color: col }); });
      const why = tk.tok === 'WS' ? 'white space: skipped' : tk.rule != null && tk.steps.filter(s => s.acc >= 0).length > 1 ? `longest match: accepted at ${tk.steps.filter(s => s.acc >= 0 && s.j > tk.pos).map(s => s.j - tk.pos).join(' and ')} chars, took ${tk.end - tk.pos}` : '';
      const tie = tk.tok === 'KEYWORD' ? ' · ID also matched with the same length; KEYWORD is listed first, so it wins the tie' : '';
      calc.textContent = `token ${k + 1}/${total}: ⟨${tk.tok}, “${tk.lex}”⟩ at ${tk.pos}–${tk.end - 1} ${why ? '· ' + why : ''}${tie}`;
    }
    function render(i, fr, o) { plot.animate(C, o && o.animate, fr.ph === 'scan' || fr.ph === 'nfa' ? 1700 : 1500, t => draw(i, fr, t)); }
    const bs = {};
    Object.entries(X.PRESETS).forEach(([key, P]) => { const b = kit.h('button', { class: 'btn btn-sm' + (key === pre ? ' on' : ''), type: 'button' }, P.name); bs[key] = b; b.addEventListener('click', () => { pre = key; re = P.re; input = P.input; inp.value = input; Object.entries(bs).forEach(([j, x]) => x.classList.toggle('on', j === key)); kit.setFrames(build(), true); }); ctrl.appendChild(b); });
    ctrl.appendChild(kit.h('span', { class: 'sim-cap' }, 'test string'));
    const inp = kit.h('input', { type: 'text', value: input, style: 'width:7rem', 'aria-label': 'Test string' }); ctrl.appendChild(inp);
    inp.addEventListener('change', () => { input = inp.value.replace(/[^a-c]/g, '').slice(0, 12); inp.value = input; kit.setFrames(build(), true); });
    ctrl.appendChild(kit.h('span', { class: 'sim-cap' }, 'source line'));
    const sinp = kit.h('input', { type: 'text', value: src, style: 'width:14rem', 'aria-label': 'Source line to scan' }); ctrl.appendChild(sinp);
    sinp.addEventListener('change', () => { src = sinp.value.slice(0, 24) || X.SOURCE; sinp.value = src; kit.setFrames(build(), true); });
    return { frames: build(), render };
  });
})();
