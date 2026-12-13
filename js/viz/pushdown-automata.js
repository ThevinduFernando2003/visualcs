/* VisualCS simulation — pushdown automata: transition rules, a run with the stack growing and shrinking, a rejected input, the nondeterministic configuration tree, the CFG → PDA construction and its derivation replay (all animated) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('pushdown-automata', function (kit) {
    const P = VCS.pda, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Pushdown automata running with a visible stack and a tree of nondeterministic choices');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    let key = 'anbn', w = P.PDAS.anbn.sample, M, R, RB, G, RG;
    const rule = t => `${t[1] || 'Λ'}, ${t[2] || 'Λ'} / ${t[4] || 'Λ'}`;
    function build() {
      M = P.PDAS[key]; R = P.search(M, w); RB = P.search(M, M.bad); G = P.cfgToPda(); RG = P.search(G, G.sample, 3000);
      return [
        { s: 0, ph: 'rules', t: `PDA for ${M.name}`, x: 'Each arrow is labelled “input, pop / push”. Λ means “no input” or “nothing”. Z is the bottom-of-stack marker.' },
        { s: 1, ph: 'run', t: `Run on “${w}”: ${R.accepted ? 'accepted' : 'rejected'}`, x: 'The tape shows the input with the read head; the column on the right is the stack (top at the top). Watch pushes and pops follow the transitions.' },
        { s: 2, ph: 'bad', t: `Run on “${M.bad}”: ${RB.accepted ? 'accepted' : 'rejected'}`, x: 'Every reachable configuration is shown; none of them reaches an accepting state with all input read, so the input is rejected.' },
        { s: 3, ph: 'tree', t: `Configuration tree for “${w}” (${R.nodes.length} configurations)`, x: 'Each node is a configuration (state, input position); its stack is written below. A node branches when more than one move applies. Green: the accepting branch.' },
        { s: 4, ph: 'cfg', t: 'CFG → PDA: S → aSa | bSb | a | b | Λ', x: 'Expand moves replace the nonterminal on top of the stack by a right-hand side; match moves pop a terminal equal to the next input symbol.' },
        { s: 5, ph: 'deriv', t: `Grammar PDA on “${G.sample}” replays a leftmost derivation`, x: 'At every step, the input read so far followed by the stack (minus Z) is the current sentential form of a leftmost derivation.', end: true }
      ];
    }
    function stateDiagram(ctx, Mach, hl) {
      const th = plot.theme(), st = [...new Set(Mach.delta.flatMap(t => [t[0], t[3]]))], pos = {}; st.forEach((s, k) => { pos[s] = [150 + k * (700 / Math.max(1, st.length - 1)), 210]; });
      const groups = {}; Mach.delta.forEach((t, k) => { const g = t[0] + '>' + t[3]; (groups[g] = groups[g] || []).push([t, k]); });
      Object.entries(groups).forEach(([g, list]) => { const [a, b] = g.split('>'), [x1, y1] = pos[a], [x2, y2] = pos[b], on = list.some(([, k]) => hl && hl(k)); const [lx, ly] = plot.arrow(ctx, x1, y1, x2, y2, on ? RED : VCS.rgba(th.text, 0.6), { r1: 30, r2: 32, w: on ? 2.6 : 1.4, loopDir: 'up' }); list.forEach(([t], j) => plot.label(ctx, rule(t), lx, (a === b ? ly - 30 : ly - 10) - j * 16, { size: 12, mono: true, weight: 800, align: 'center', color: on ? RED : th.text, bg: th.surface })); });
      st.forEach(s => { const [x, y] = pos[s]; ctx.save(); ctx.beginPath(); ctx.arc(x, y, 30, 0, 7); ctx.fillStyle = th.surface; ctx.fill(); ctx.fillStyle = VCS.rgba(Mach.accept.includes(s) ? GREEN : BLUE, 0.15); ctx.fill(); ctx.strokeStyle = Mach.accept.includes(s) ? GREEN : BLUE; ctx.lineWidth = 2; ctx.stroke(); if (Mach.accept.includes(s)) { ctx.beginPath(); ctx.arc(x, y, 25, 0, 7); ctx.stroke(); } ctx.restore(); plot.label(ctx, s, x, y + 5, { size: 14, weight: 800, align: 'center', mono: true }); });
      const [sx, sy] = pos[Mach.start]; plot.arrow(ctx, sx - 80, sy, sx - 30, sy, th.text, { w: 1.6 });
    }
    function tapeStack(ctx, input, node, x0 = 40, y0 = 300) {
      const th = plot.theme();
      input.split('').forEach((ch, j) => { ctx.fillStyle = VCS.rgba(j < node.i ? GREY : BLUE, j < node.i ? 0.25 : 0.12); ctx.fillRect(x0 + j * 40, y0, 36, 36); plot.label(ctx, ch, x0 + j * 40 + 18, y0 + 24, { size: 16, weight: 800, mono: true, align: 'center', color: j < node.i ? th.muted : th.text }); });
      plot.label(ctx, '▲', x0 + node.i * 40 + 18, y0 + 56, { size: 14, align: 'center', color: RED });
      const sx = 900; plot.label(ctx, 'stack', sx + 30, 30, { size: 12, weight: 800, align: 'center', color: th.muted });
      node.st.split('').forEach((c, j) => { const y = 48 + j * 34; ctx.fillStyle = VCS.rgba(c === 'Z' ? GREY : PURPLE, 0.25); ctx.fillRect(sx, y, 60, 30); ctx.strokeStyle = th.axis; ctx.strokeRect(sx, y, 60, 30); plot.label(ctx, c, sx + 30, y + 21, { size: 15, weight: 800, mono: true, align: 'center' }); });
    }
    function draw(i, fr, t) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill">${M.name}</span><span class="ht-pill ${R.accepted ? 'g' : 'r'}">“${w}” ${R.accepted ? 'accepted' : 'rejected'}</span><span class="ht-pill b">${R.nodes.length} configurations</span><span class="ht-pill">${M.delta.length} transitions</span>`;
      if (fr.ph === 'rules') { stateDiagram(ctx, M, null); M.delta.slice(0, Math.ceil(t * M.delta.length)).forEach((tt, k) => plot.label(ctx, `δ(${tt[0]}, ${tt[1] || 'Λ'}, ${tt[2] || 'Λ'}) = (${tt[3]}, ${tt[4] || 'Λ'})`, 40, 300 + k * 18, { size: 12, mono: true })); calc.textContent = 'read “a, Λ / A” as: read a, pop nothing, push A'; return; }
      if (fr.ph === 'run' || fr.ph === 'bad') {
        const Rr = fr.ph === 'run' ? R : RB, input = fr.ph === 'run' ? w : M.bad, path = Rr.accepted ? Rr.path : (() => { let best = 0; Rr.nodes.forEach((n, k) => { if (n.i > Rr.nodes[best].i || (n.i === Rr.nodes[best].i && n.depth > Rr.nodes[best].depth)) best = k; }); const p = []; for (let k = best; k >= 0; k = Rr.nodes[k].parent) p.unshift(k); return p; })();
        const k = Math.min(path.length - 1, Math.floor(t * path.length)), node = Rr.nodes[path[k]], rl = node.rule;
        ctx.save(); ctx.translate(-60, -60); ctx.scale(0.95, 0.95); stateDiagram(ctx, M, r => r === rl); ctx.restore();
        tapeStack(ctx, input, node);
        const done = k === path.length - 1;
        plot.label(ctx, `(${node.q}, ${input.slice(node.i) || 'Λ'}, ${node.st})`, 40, 280, { size: 14, weight: 800, mono: true, color: done ? (Rr.accepted ? GREEN : RED) : th.text });
        calc.textContent = done ? (Rr.accepted ? 'all input read in an accepting state: ACCEPT' : `stuck: no transition applies from (${node.q}, ${input.slice(node.i) || 'Λ'}, top ${node.st[0]}) — REJECT`) : rl != null ? `applied δ: ${rule(M.delta[rl])}` : 'start';
        return;
      }
      if (fr.ph === 'tree') {
        const nodes = R.nodes.slice(0, 60), objs = nodes.map((n, k) => ({ label: `${n.q}·${n.i}`, st: n.st, k, kids: [] })); nodes.forEach((n, k) => { if (n.parent >= 0 && objs[n.parent]) objs[n.parent].kids.push(objs[k]); });
        const onPath = new Set(R.path), n = Math.ceil(t * objs.length);
        plot.tree(ctx, objs[0], { x: 20, y: 20, w: 960, h: 330 }, { r: 13, size: 8, maxDy: 46, upto: n, color: o => (onPath.has(o.k) ? GREEN : GREY), hl: o => R.acc === o.k, sub: o => o.st });
        calc.textContent = R.accepted ? `accepting branch: ${R.path.map(k => `${R.nodes[k].q}·${R.nodes[k].i}`).join(' → ')}` : 'no branch accepts';
        return;
      }
      if (fr.ph === 'cfg') { G.delta.slice(0, Math.ceil(t * G.delta.length)).forEach((tt, k) => { const kind = k === 0 ? 'start' : tt[1] === '' && tt[2] === 'Z' ? 'finish' : tt[1] === '' ? 'expand' : 'match'; plot.label(ctx, `δ(${tt[0]}, ${tt[1] || 'Λ'}, ${tt[2]}) = (${tt[3]}, ${tt[4] || 'Λ'})`, 60, 40 + k * 36, { size: 15, mono: true, weight: 700 }); plot.label(ctx, kind, 460, 40 + k * 36, { size: 13, weight: 800, color: { start: GREY, finish: GREY, expand: PURPLE, match: GREEN }[kind] }); }); calc.textContent = 'one expand move per production, one match move per terminal'; return; }
      const path = RG.path, k = Math.min(path.length - 1, Math.floor(t * path.length)), node = RG.nodes[path[k]];
      tapeStack(ctx, G.sample, node, 40, 60);
      const deriv = P.derivationFromRun(G, { ...RG, path: path.slice(0, k + 1) });
      plot.label(ctx, 'leftmost derivation so far', 40, 170, { size: 13, weight: 800, color: PURPLE });
      plot.label(ctx, deriv.join(' ⇒ '), 40, 200, { size: 16, mono: true, weight: 800 });
      plot.label(ctx, `read “${G.sample.slice(0, node.i)}” + stack “${node.st.replace('Z', '')}” = ${(G.sample.slice(0, node.i) + node.st.replace('Z', '')) || 'Λ'}`, 40, 250, { size: 14, mono: true, color: th.muted });
      calc.textContent = node.rule != null ? `${G.delta[node.rule][1] ? 'match' : G.delta[node.rule][2] === 'Z' ? (node.rule === 0 ? 'start' : 'finish') : 'expand'}: ${rule(G.delta[node.rule])}` : 'start';
    }
    function render(i, fr, o) { plot.animate(C, o && o.animate, fr.ph === 'run' || fr.ph === 'deriv' ? 1800 : 1400, tt => draw(i, fr, tt)); }
    Object.entries(P.PDAS).forEach(([k, m]) => { const b = kit.h('button', { class: 'btn btn-sm', type: 'button' }, m.name); b.addEventListener('click', () => { key = k; w = m.sample; inp.value = w; kit.setFrames(build(), true); }); ctrl.appendChild(b); });
    ctrl.appendChild(kit.h('span', { class: 'sim-cap' }, 'input'));
    const inp = kit.h('input', { type: 'text', value: w, style: 'width:9rem', 'aria-label': 'Input string' }); ctrl.appendChild(inp);
    inp.addEventListener('change', () => { w = inp.value.replace(/\s/g, '').slice(0, 12); inp.value = w; kit.setFrames(build(), true); });
    return { frames: build(), render };
  });
})();
