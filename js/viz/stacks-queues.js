/* VisualCS simulation — stacks and queues: bracket matching with a stack, shunting-yard infix-to-postfix token by token, postfix evaluation, the monotonic stack for next-greater elements, a 4-slot circular buffer with wrapping head and tail, and the sliding-window maximum with a deque (slider: window size k), from VCS.core */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('stacks-queues', function (kit) {
    const C = VCS.core, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = plot.canvas(kit.stage, 1000, 440, 'Stacks and queues');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed';
    const EXPR = '3 + 4 * 2 / ( 1 - 5 ) ^ 2 ^ 3', NG = [4, 1, 6, 3, 2, 8, 5], WA = [3, 1, 4, 1, 5, 9, 2, 6, 5, 3];
    const RING = [['e', 10], ['e', 20], ['e', 30], ['d'], ['e', 40], ['e', 50], ['e', 60], ['d']];
    let k = 3;
    const fmt = v => Number.isInteger(v) ? String(v) : String(+v.toFixed(6));
    /* vertical stack: bottom at y0, top drawn last and highlighted */
    function stack(ctx, th, x, y0, items, title, c) {
      plot.label(ctx, title, x + 50, y0 + 26, { size: 12, weight: 800, align: 'center', color: th.muted });
      ctx.strokeStyle = th.muted; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 6, y0 - 330); ctx.lineTo(x - 6, y0 + 4); ctx.lineTo(x + 106, y0 + 4); ctx.lineTo(x + 106, y0 - 330); ctx.stroke();
      items.forEach((v, i) => { const y = y0 - (i + 1) * 36, top = i === items.length - 1; ctx.fillStyle = VCS.rgba(c, top ? 0.4 : 0.14); ctx.fillRect(x, y, 100, 32); ctx.strokeStyle = c; ctx.lineWidth = top ? 2.5 : 1.5; ctx.strokeRect(x, y, 100, 32); plot.label(ctx, String(v), x + 50, y + 22, { size: 15, weight: 800, mono: true, align: 'center', color: th.text }); });
      if (items.length) plot.label(ctx, '← top', x + 112, y0 - items.length * 36 + 20, { size: 12, weight: 800, color: c });
    }
    function cells(ctx, th, x, y, vals, o = {}) {
      vals.forEach((v, i) => { const c = (o.col && o.col(i)) || null; ctx.fillStyle = c ? VCS.rgba(c, 0.3) : 'transparent'; ctx.fillRect(x + i * 64, y, 58, 44); ctx.strokeStyle = c || th.muted; ctx.lineWidth = c ? 2.5 : 1.2; ctx.strokeRect(x + i * 64, y, 58, 44); plot.label(ctx, v == null ? '' : String(v), x + i * 64 + 29, y + 28, { size: 16, weight: 800, mono: true, align: 'center', color: th.text }); if (o.idx) plot.label(ctx, String(i), x + i * 64 + 29, y + 62, { size: 11, mono: true, align: 'center', color: th.muted }); });
    }
    function build() {
      const f = [];
      [['{[()()]}', 0], ['([)]', 0]].forEach(([s]) => { const b = C.brackets(s); b.trace.forEach((r, j) => f.push({ s: 0, kind: 'br', str: s, r, b, last: j === b.trace.length - 1, t: `“${s}” char ${r[0]} '${r[1]}': ${r[2]}${r[2] === 'mismatch' ? ` — top is '${r[3].slice(-1)}' → unbalanced at index ${r[0]}` : ` → stack ${r[3] || '(empty)'}`}${j === b.trace.length - 1 && r[2] !== 'mismatch' ? (b.ok ? ' → stack empty at the end: balanced' : ' → openers left over: unbalanced') : ''}`, x: 'The most recent unmatched opener is always on top — last in, first out.' })); });
      const sy = C.toPostfix(EXPR);
      sy.trace.forEach((r, j) => f.push({ s: 1, kind: 'sy', r, j, t: r[0] === 'end' ? `end of input: pop the remaining operators → ${r[1]}` : `token ${r[0]} → output “${r[1]}”, operator stack [${r[2]}]`, x: 'An operator waits on the stack until one of lower precedence (or a “)”) arrives; ^ is right-associative, so it does not pop another ^.' }));
      const ev = C.evalPostfix(sy.out);
      ev.trace.forEach((r, j) => f.push({ s: 2, kind: 'ev', r, j, out: sy.out, t: /\d/.test(r[0]) ? `push ${r[0]}` + ` → stack [${r[1].map(fmt).join(', ')}]` : `${r[0]}: pop two, push the result → stack [${r[1].map(fmt).join(', ')}]` + (j === ev.trace.length - 1 ? ` → value ${fmt(ev.value)}` : ''), x: 'No precedence rules are needed any more: the order of the postfix tokens already encodes them.' }));
      const ng = C.nextGreater(NG);
      ng.trace.forEach((r, j) => f.push({ s: 3, kind: 'ng', r, j, ng, t: `read ${r[1]} (index ${r[0]}): pop every smaller value and record ${r[1]} as its answer → stack [${r[2].join(', ')}]` + (j === NG.length - 1 ? ` · answers [${ng.res.join(', ')}], ${ng.pops} pops + ${ng.pushes} pushes` : ''), x: 'The stack stays decreasing; each index is pushed once and popped at most once, so the whole pass is O(n).' }));
      C.ring(4, RING).forEach((r, j) => f.push({ s: 4, kind: 'ring', r, j, t: `${r.note} → head ${r.head}, tail ${r.tail}, size ${r.size}/4`, x: 'tail = (head + size) mod capacity: both indices wrap round, so no element ever shifts.' }));
      const wm = C.windowMax(WA, k);
      wm.trace.forEach((r, j) => f.push({ s: 5, kind: 'wm', r, j, wm, t: `i = ${r[0]} (value ${r[1]}): deque holds [${r[2].join(', ')}]` + (r[3] != null ? ` → window max ${r[3]}` : ' (window not full yet)') + (j === WA.length - 1 ? ` · maxima [${wm.res.join(', ')}], ${wm.ops} deque operations vs ${wm.naive} comparisons naively` : ''), x: 'Values in the deque decrease from front to back; a new value evicts smaller ones, which can never be a maximum again.', end: j === WA.length - 1 }));
      return f;
    }
    function render(i, fr) {
      cv.clear(); const ctx = cv.ctx, th = plot.theme();
      if (fr.kind === 'br') {
        const s = fr.str, at = fr.r[0];
        [...s].forEach((ch, j) => { const c = j === at ? (fr.r[2] === 'mismatch' ? RED : AMBER) : j < at ? GREEN : null; ctx.fillStyle = c ? VCS.rgba(c, 0.25) : 'transparent'; ctx.fillRect(60 + j * 54, 70, 48, 54); ctx.strokeStyle = c || th.muted; ctx.lineWidth = 1.5; ctx.strokeRect(60 + j * 54, 70, 48, 54); plot.label(ctx, ch, 84 + j * 54, 106, { size: 24, weight: 800, mono: true, align: 'center', color: th.text }); plot.label(ctx, String(j), 84 + j * 54, 142, { size: 11, mono: true, align: 'center', color: th.muted }); });
        plot.label(ctx, `input “${s}”`, 60, 50, { size: 14, weight: 800, color: th.text });
        [['opener ( [ {', 'push it'], ['closer ) ] }', 'the top must be its partner → pop'], ['closer, wrong top or empty stack', 'unbalanced here'], ['end of input', 'balanced only if the stack is empty']].forEach(([k, v], j) => { plot.label(ctx, k, 60, 210 + j * 34, { size: 14, weight: 800, color: th.text }); plot.label(ctx, '→ ' + v, 320, 210 + j * 34, { size: 14, color: th.muted }); });
        stack(ctx, th, 720, 400, [...fr.r[3]], 'stack of openers', fr.r[2] === 'mismatch' ? RED : BLUE);
        head.innerHTML = `<span class="ht-pill">BRACKETS</span><span class="ht-pill ${fr.r[2] === 'mismatch' ? 'r' : fr.last && fr.b.ok ? 'g' : 'b'}">${fr.r[2] === 'mismatch' ? 'mismatch' : fr.last && fr.b.ok ? 'balanced' : fr.r[2]}</span>`;
      } else if (fr.kind === 'sy' || fr.kind === 'ev') {
        const toks = fr.kind === 'sy' ? C.tokens(EXPR) : fr.out, cur = fr.kind === 'sy' ? (fr.r[0] === 'end' ? toks.length : fr.j) : fr.j;
        plot.label(ctx, fr.kind === 'sy' ? 'infix input' : 'postfix input', 40, 40, { size: 13, weight: 800, color: th.text });
        toks.forEach((t, j) => { const c = j === cur ? AMBER : j < cur ? GREEN : null; ctx.fillStyle = c ? VCS.rgba(c, 0.22) : 'transparent'; ctx.fillRect(40 + j * 44, 54, 40, 40); ctx.strokeStyle = c || th.muted; ctx.lineWidth = 1.3; ctx.strokeRect(40 + j * 44, 54, 40, 40); plot.label(ctx, t, 60 + j * 44, 80, { size: 16, weight: 800, mono: true, align: 'center', color: th.text }); });
        if (fr.kind === 'sy') {
          plot.label(ctx, 'output queue (postfix so far)', 40, 150, { size: 13, weight: 800, color: GREEN });
          (fr.r[1] ? fr.r[1].split(' ') : []).forEach((t, j) => { ctx.fillStyle = VCS.rgba(GREEN, 0.18); ctx.fillRect(40 + j * 44, 164, 40, 40); ctx.strokeStyle = GREEN; ctx.strokeRect(40 + j * 44, 164, 40, 40); plot.label(ctx, t, 60 + j * 44, 190, { size: 16, weight: 800, mono: true, align: 'center', color: th.text }); });
          plot.table(ctx, 40, 250, [['operator', '+ −', '* /', '^'], ['precedence', '1', '2', '3'], ['associativity', 'left', 'left', 'right']], { colW: [120, 70, 70, 70], rowH: 26, head: true });
          stack(ctx, th, 760, 410, fr.r[2] ? fr.r[2].split(' ') : [], 'operator stack', PURPLE);
          head.innerHTML = `<span class="ht-pill">SHUNTING-YARD</span><span class="ht-pill b">${fr.r[0] === 'end' ? 'flush' : 'token ' + (fr.j + 1)}</span>`;
        } else {
          stack(ctx, th, 760, 410, fr.r[1].map(fmt), 'value stack', BLUE);
          if (!/\d/.test(fr.r[0])) plot.label(ctx, `${fr.r[0]} takes the top two values: second-from-top ${fr.r[0]} top`, 40, 160, { size: 14, weight: 800, color: AMBER });
          if (fr.j === fr.out.length - 1) plot.label(ctx, `result = ${fmt(fr.r[1][0])}  (= 3 + 8 / 65 536)`, 40, 220, { size: 18, weight: 800, color: GREEN });
          head.innerHTML = `<span class="ht-pill">EVALUATE</span><span class="ht-pill b">token ${fr.j + 1} / ${fr.out.length}</span>`;
        }
      } else if (fr.kind === 'ng') {
        const known = NG.map(() => null), st = []; /* answers known after reading index j */
        NG.slice(0, fr.j + 1).forEach((x, i) => { while (st.length && NG[st[st.length - 1]] < x) known[st.pop()] = x; st.push(i); });
        plot.label(ctx, 'array', 60, 50, { size: 13, weight: 800, color: th.text });
        cells(ctx, th, 60, 60, NG, { idx: true, col: i => i === fr.j ? AMBER : st.includes(i) ? BLUE : i < fr.j ? GREEN : null });
        plot.label(ctx, 'next greater (so far)', 60, 170, { size: 13, weight: 800, color: GREEN });
        cells(ctx, th, 60, 180, known.map((v, i) => v != null ? v : i <= fr.j ? '?' : ''), { col: i => known[i] != null ? GREEN : null });
        if (fr.j === NG.length - 1) plot.label(ctx, 'still on the stack at the end → no greater element (−1)', 60, 270, { size: 13, weight: 800, color: RED });
        stack(ctx, th, 760, 410, fr.r[2], 'stack (decreasing)', BLUE);
        head.innerHTML = `<span class="ht-pill">MONOTONIC STACK</span><span class="ht-pill b">index ${fr.j}</span>`;
      } else if (fr.kind === 'ring') {
        const r = fr.r, cx = 300, cy = 230, R = 130;
        for (let s = 0; s < 4; s++) {
          const a0 = -Math.PI / 2 + s * Math.PI / 2 - Math.PI / 4, a1 = a0 + Math.PI / 2, used = r.buf[s] != null;
          ctx.beginPath(); ctx.arc(cx, cy, R, a0 + 0.03, a1 - 0.03); ctx.arc(cx, cy, R - 60, a1 - 0.03, a0 + 0.03, true); ctx.closePath(); ctx.fillStyle = used ? VCS.rgba(BLUE, 0.3) : VCS.rgba('#94a3b8', 0.12); ctx.fill(); ctx.strokeStyle = used ? BLUE : th.muted; ctx.lineWidth = 1.5; ctx.stroke();
          const am = (a0 + a1) / 2; plot.label(ctx, used ? String(r.buf[s]) : '—', cx + Math.cos(am) * (R - 30), cy + Math.sin(am) * (R - 30) + 6, { size: 17, weight: 800, mono: true, align: 'center', color: th.text });
          plot.label(ctx, 'slot ' + s, cx + Math.cos(am) * (R + 26), cy + Math.sin(am) * (R + 26) + 4, { size: 12, mono: true, align: 'center', color: th.muted });
        }
        const mark = (s, txt, c, off) => { const am = -Math.PI / 2 + s * Math.PI / 2 + off; plot.arrow(ctx, cx + Math.cos(am) * (R + 70), cy + Math.sin(am) * (R + 70), cx + Math.cos(am) * (R + 6), cy + Math.sin(am) * (R + 6), c, { w: 2.5 }); plot.label(ctx, txt, cx + Math.cos(am) * (R + 86), cy + Math.sin(am) * (R + 86) + 4, { size: 13, weight: 800, align: 'center', color: c }); };
        mark(r.head, 'head', GREEN, -0.18); mark(r.tail, 'tail', RED, 0.18);
        plot.table(ctx, 600, 60, [['#', 'operation', 'head', 'tail', 'size']].concat(C.ring(4, RING).slice(0, fr.j + 1).map((q, j) => [String(j + 1), q.note.replace(/: cannot enqueue/, ' →'), String(q.head), String(q.tail), String(q.size)])), { colW: [30, 210, 50, 50, 50], rowH: 26, head: true, color: (a, b) => a === fr.j + 1 ? (/full|empty/.test(fr.r.note) ? RED : AMBER) : null });
        head.innerHTML = `<span class="ht-pill">CIRCULAR QUEUE</span><span class="ht-pill ${/full/.test(r.note) ? 'r' : 'b'}">${r.size}/4</span>`;
      } else {
        const r = fr.r, lo = Math.max(0, r[0] - k + 1);
        plot.label(ctx, `array, window k = ${k}`, 40, 50, { size: 13, weight: 800, color: th.text });
        cells(ctx, th, 40, 60, WA, { idx: true, col: i => i === r[0] ? AMBER : i >= lo && i <= r[0] ? BLUE : null });
        ctx.strokeStyle = PURPLE; ctx.lineWidth = 3; ctx.strokeRect(36 + lo * 64, 56, (r[0] - lo + 1) * 64 - 2, 52);
        plot.label(ctx, 'deque (front → back), values decreasing', 40, 170, { size: 13, weight: 800, color: PURPLE });
        cells(ctx, th, 40, 180, r[2], { col: j => j === 0 ? GREEN : PURPLE });
        plot.label(ctx, 'window maxima', 40, 290, { size: 13, weight: 800, color: GREEN });
        cells(ctx, th, 40, 300, fr.wm.res.slice(0, Math.max(0, r[0] - k + 2)), { col: () => GREEN });
        head.innerHTML = `<span class="ht-pill">WINDOW MAX</span><span class="ht-pill b">k = ${k}</span>` + (fr.end ? `<span class="ht-pill g">${fr.wm.ops} vs ${fr.wm.naive}</span>` : '');
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'window size k', 1, 6, 1, k, v => { k = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
