/* VisualCS simulation — Turing machines: transition table, tape and head moving step by step, space–time diagram of the whole run, step-count growth, binary encoding for a universal TM, and the machine hierarchy (all animated) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('turing-machines', function (kit) {
    const T = VCS.tm, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'A Turing machine running on its tape, with a space–time diagram of the computation');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    const SC = { _: GREY, a: BLUE, b: GREEN, c: AMBER, X: '#1e3a8a', Y: '#14532d', Z: '#7c2d12', 0: BLUE, 1: PURPLE, '+': AMBER };
    let key = 'abc', input = T.TMS.abc.input, M, R;
    function build() {
      M = T.TMS[key]; R = T.run(M, input);
      return [
        { s: 0, ph: 'table', t: `${M.name}: ${Object.keys(M.delta).length} transitions`, x: `Strategy: ${M.note}. Each row says: in this state, reading this symbol, write, move and switch state.` },
        { s: 1, ph: 'run', t: `Run on “${input}”: ${R.accepted ? 'halts (accept)' : R.halted ? 'halts (reject)' : 'still running'} after ${R.steps} steps`, x: 'The head (triangle) reads the highlighted cell; the state is shown above it. The tape grows as the head moves into blanks.' },
        { s: 2, ph: 'spacetime', t: 'Space–time diagram', x: 'Each row is the tape after one step (time runs downwards); the outlined cell is the head. Zig-zags are sweeps back and forth across the tape.' },
        { s: 3, ph: 'growth', t: 'Steps vs input size for aⁿbⁿcⁿ', x: 'Each of the n rounds walks across O(n) cells, so the step count grows like n² — a single tape forces lots of walking.' },
        { s: 4, ph: 'encode', t: 'Encoding the machine as a string', x: 'States and symbols are numbered and written in unary (0, 00, 000…), fields separated by 1 and transitions by 11. A universal TM reads this string plus the input and simulates the machine.' },
        { s: 5, ph: 'hier', t: 'Where Turing machines sit', x: 'Each model adds memory: none (finite automata), a stack (pushdown automata), a rewritable tape (Turing machines). Turing machines that always halt decide; others may only recognise.', end: true }
      ];
    }
    function tape(ctx, s, y, cw = 44, x0 = 40, hl = true) {
      const th = plot.theme(); s.tape.split('').forEach((c, j) => { const x = x0 + j * cw, on = j === s.h && hl; ctx.fillStyle = VCS.rgba(SC[c] || GREY, c === '_' ? 0.08 : 0.25); ctx.fillRect(x, y, cw - 4, cw - 4); ctx.strokeStyle = on ? RED : th.axis; ctx.lineWidth = on ? 3 : 1; ctx.strokeRect(x, y, cw - 4, cw - 4); plot.label(ctx, c === '_' ? '␣' : c, x + (cw - 4) / 2, y + cw / 2 + 4, { size: cw > 30 ? 16 : 10, weight: 800, mono: true, align: 'center', color: c === '_' ? GREY : th.text }); });
    }
    function draw(i, fr, t) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill">${M.name}</span><span class="ht-pill b">input “${input}”</span><span class="ht-pill ${R.accepted ? 'g' : 'r'}">${R.accepted ? 'accept' : 'reject'} · ${R.steps} steps</span>${key !== 'abc' ? `<span class="ht-pill">output “${R.out}”</span>` : ''}`;
      if (fr.ph === 'table') {
        const rows = Object.entries(M.delta), n = Math.ceil(t * rows.length), per = 10;
        ['state', 'read', '→ state', 'write', 'move'].forEach((h2, k) => [0, 1].forEach(col => plot.label(ctx, h2, 40 + col * 480 + k * 90, 30, { size: 12, weight: 800, color: th.muted })));
        rows.slice(0, n).forEach(([k2, v], j) => { const [q, a] = k2.split(','), col = Math.floor(j / per), y = 58 + (j % per) * 32; [q, a === '_' ? '␣' : a, v[0], v[1] === '_' ? '␣' : v[1], v[2]].forEach((c, k) => plot.label(ctx, c, 40 + col * 480 + k * 90, y, { size: 14, mono: true, weight: 700, color: k === 2 && /^h/.test(c) ? GREEN : th.text })); });
        calc.textContent = 'any (state, symbol) pair without a row means: halt and reject';
        return;
      }
      if (fr.ph === 'run') {
        const k = Math.min(R.trace.length - 1, Math.floor(t * R.trace.length)), s = R.trace[k], cw = Math.min(56, 900 / Math.max(8, s.tape.length));
        tape(ctx, s, 180, cw);
        const hx = 40 + s.h * cw + (cw - 4) / 2; ctx.save(); ctx.fillStyle = RED; ctx.beginPath(); ctx.moveTo(hx, 170); ctx.lineTo(hx - 10, 150); ctx.lineTo(hx + 10, 150); ctx.closePath(); ctx.fill(); ctx.restore();
        plot.label(ctx, s.q, hx, 138, { size: 16, weight: 800, align: 'center', color: /^h/.test(s.q) ? (s.q === 'ha' ? GREEN : RED) : PURPLE });
        plot.label(ctx, `step ${k} / ${R.steps}`, 40, 60, { size: 14, weight: 800 });
        const prev = R.trace[k - 1]; if (prev) { const tr = M.delta[prev.q + ',' + (prev.tape[prev.h] || '_')]; if (tr) plot.label(ctx, `δ(${prev.q}, ${prev.tape[prev.h] === '_' ? '␣' : prev.tape[prev.h]}) = (${tr[0]}, ${tr[1] === '_' ? '␣' : tr[1]}, ${tr[2]})`, 40, 90, { size: 15, mono: true, weight: 800, color: AMBER }); }
        calc.textContent = k === R.trace.length - 1 ? (R.accepted ? `halted in the accepting state${key !== 'abc' ? ` — tape now “${R.out}”` : ''}` : 'no transition applies: halt and reject') : `configuration ${s.tape.slice(0, s.h)}[${s.q}]${s.tape.slice(s.h)}`;
        return;
      }
      if (fr.ph === 'spacetime') {
        const rows = R.trace, n = Math.ceil(t * rows.length), maxw = Math.max(...rows.map(r => r.tape.length + r.lo)), minlo = Math.min(...rows.map(r => r.lo)), wcells = maxw - minlo, cw = Math.min(40, 900 / wcells), rh = Math.min(16, 370 / rows.length);
        rows.slice(0, n).forEach((r, k) => { const off = r.lo - minlo; r.tape.split('').forEach((c, j) => { const x = 50 + (off + j) * cw, y = 14 + k * rh; ctx.fillStyle = VCS.rgba(SC[c] || GREY, c === '_' ? 0.05 : 0.45); ctx.fillRect(x, y, cw - 1, rh - 1); if (j === r.h) { ctx.strokeStyle = RED; ctx.lineWidth = 2; ctx.strokeRect(x, y, cw - 1, rh - 1); } }); });
        plot.label(ctx, 'time ↓', 6, 30, { size: 11, color: th.muted }); plot.label(ctx, 'tape →', 50, 398, { size: 11, color: th.muted });
        calc.textContent = `${rows.length} configurations; colours: a blue, b green, c amber, marked X/Y/Z dark; red outline = head`;
        return;
      }
      if (fr.ph === 'growth') {
        const g = T.growth(12), X0 = 70, W = 860, Y0 = 350, H = 290, mx = g[g.length - 1][1], X = n => X0 + (n - 1) / 11 * W, Y = s => Y0 - s / mx * H;
        plot.line(ctx, [[X0, Y0], [X0 + W, Y0]], th.axis, 1); plot.line(ctx, [[X0, Y0], [X0, Y0 - H]], th.axis, 1);
        g.forEach(([n]) => plot.label(ctx, String(n), X(n), Y0 + 16, { size: 10, align: 'center', color: th.muted })); [0, Math.round(mx / 2), mx].forEach(s => plot.label(ctx, String(s), X0 - 8, Y(s) + 4, { size: 10, align: 'right', color: th.muted }));
        const k = Math.ceil(t * g.length); g.slice(0, k).forEach(([n, s]) => { ctx.save(); ctx.fillStyle = BLUE; ctx.beginPath(); ctx.arc(X(n), Y(s), 6, 0, 7); ctx.fill(); ctx.restore(); plot.label(ctx, String(s), X(n), Y(s) - 10, { size: 10, align: 'center', weight: 800 }); });
        const c = g[g.length - 1][1] / 144; if (t > 0.6) { const pts = []; for (let n = 1; n <= 12; n += 0.2) pts.push([X(n), Y(c * n * n)]); plot.line(ctx, pts, RED, 1.8, [6, 4]); plot.label(ctx, `≈ ${c.toFixed(2)} n²`, X(9), Y(c * 81) - 14, { size: 12, weight: 800, color: RED }); }
        plot.label(ctx, 'n (input aⁿbⁿcⁿ, length 3n)', X0 + W, Y0 + 34, { size: 11, align: 'right', color: th.muted });
        calc.textContent = `steps: ${g.map(x => x[1]).join(', ')} — a two-tape machine could do it in O(n), a single tape needs Θ(n²)`;
        return;
      }
      if (fr.ph === 'encode') {
        const E = T.encode(M), n = Math.ceil(t * E.parts.length);
        plot.label(ctx, `states: ${E.states.map((s, k) => `${s} = ${'0'.repeat(k + 1)}`).join('  ')}`, 30, 34, { size: 13, mono: true, weight: 700 });
        plot.label(ctx, `symbols: ${E.syms.map((s, k) => `${s === '_' ? '␣' : s} = ${'0'.repeat(k + 1)}`).join('  ')}   moves: L = 0, R = 00, S = 000`, 30, 58, { size: 13, mono: true, weight: 700 });
        Object.entries(M.delta).slice(0, n).forEach(([k2, v], j) => { const y = 92 + j * 22; if (y > 360) return; plot.label(ctx, `δ(${k2}) = (${v.join(', ')})`, 30, y, { size: 12, mono: true }); plot.label(ctx, E.parts[j], 330, y, { size: 12, mono: true, weight: 800, color: PURPLE }); });
        calc.textContent = `e(T) has ${E.code.length} bits — just a string, so machines can be the input of other machines`;
        return;
      }
      const lv = [['Finite automata', 'regular', 'finite memory', GREY], ['Pushdown automata', 'context-free', '+ stack', BLUE], ['Turing machines that always halt', 'decidable (recursive)', '+ rewritable tape', PURPLE], ['Turing machines', 'recursively enumerable', 'may run forever', AMBER]];
      lv.forEach(([nm, cls, how, col], k) => { if (t * 4 < k) return; const r = 1 - k * 0; const w = 260 + k * 160, h = 90 + k * 75; ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.fillStyle = VCS.rgba(col, 0.06); ctx.beginPath(); ctx.ellipse(500, 360 - h / 2, w / 2, h / 2, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore(); void r; plot.label(ctx, `${nm}: ${cls}`, 500, 360 - h + 22, { size: 12, weight: 800, align: 'center', color: col }); plot.label(ctx, how, 500, 360 - h + 38, { size: 10, align: 'center', color: th.muted }); });
      calc.textContent = 'aⁿbⁿ sits in the PDA ring; aⁿbⁿcⁿ needs the TM ring; the halting problem is in the outer ring but not decidable';
    }
    function render(i, fr, o) { plot.animate(C, o && o.animate, fr.ph === 'run' || fr.ph === 'spacetime' ? 2000 : 1400, tt => draw(i, fr, tt)); }
    Object.entries(T.TMS).forEach(([k, m]) => { const b = kit.h('button', { class: 'btn btn-sm', type: 'button' }, m.name); b.addEventListener('click', () => { key = k; input = m.input; inp.value = input; kit.setFrames(build(), true); }); ctrl.appendChild(b); });
    ctrl.appendChild(kit.h('span', { class: 'sim-cap' }, 'input'));
    const inp = kit.h('input', { type: 'text', value: input, style: 'width:9rem', 'aria-label': 'Tape input' }); ctrl.appendChild(inp);
    inp.addEventListener('change', () => { input = inp.value.replace(/\s/g, '').slice(0, 14); inp.value = input; kit.setFrames(build(), true); });
    return { frames: build(), render };
  });
})();
