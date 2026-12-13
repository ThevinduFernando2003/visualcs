/* VisualCS simulation — recursive descent: grammar to procedures, line-by-line execution with call stack and token pointer, activation tree, post-order production output, call counts vs the LL(1) version, and error detection (all animated) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('recursive-descent', function (kit) {
    const R = VCS.rd, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Recursive-descent parser: code, call stack, activation tree, production output and errors');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    const PC = { S: PURPLE, E: BLUE, T: GREEN, P: AMBER };
    let src = R.SAMPLE, bad = R.BAD, A, B;
    function build() {
      A = R.run(src); B = R.run(bad);
      return [
        { s: 0, ph: 'rrpg', t: 'From the LL(1) grammar to procedures', x: 'Tail nonterminals (SL, Z, Y, X) exist only to make the grammar LL(1). Written with *, + and ? they become loops and ifs, leaving four procedures: S, E, T and P.' },
        { s: 1, ph: 'run', t: `Executing the parser on ${A.toks.length - 1} tokens`, x: 'The highlighted line is running. The call stack (right) holds the procedures in progress; the token pointer shows the lookahead. Calls push frames, returns pop them.' },
        { s: 2, ph: 'tree', t: 'The activation tree is the parse tree', x: 'Every call becomes a node under its caller, every read a leaf. Nodes appear in the order the parser creates them — top-down, left to right.' },
        { s: 3, ph: 'writes', t: `Writing productions on exit: ${A.writes.length} lines`, x: 'Each procedure writes the original-grammar production it used just before returning, so children are written before parents (post-order). Read upwards, the list is a rightmost derivation.' },
        { s: 4, ph: 'compare', t: 'Loops vs tail recursion: procedure calls', x: 'The same inputs parsed with the LL(1)-grammar procedures (E → T Y, Y → + T Y | ε …) need a call for every tail nonterminal; the loop version does not.' },
        { s: 5, ph: 'error', t: B.ok ? 'This program has no syntax error' : `Syntax error at token ${B.err.at + 1}`, x: 'A predictive parser fails the moment the lookahead is not in any select set. The procedure that fails knows exactly what it expected.', end: true }
      ];
    }
    function listing(ctx, x0, y0, hi, err) {
      const th = plot.theme();
      R.CODE.forEach(([p, line], k) => {
        const y = y0 + k * 19, on = k === hi;
        if (on) { ctx.fillStyle = VCS.rgba(err ? RED : AMBER, 0.3); ctx.fillRect(x0 - 4, y - 14, 420, 18); }
        plot.label(ctx, line, x0, y, { size: 12, mono: true, weight: on || line.startsWith('proc') ? 800 : 500, color: line.startsWith('proc') ? PC[p] : th.text });
      });
    }
    function tokens(ctx, run, ip, x0, y0, errAt) {
      const th = plot.theme();
      run.toks.forEach((t, k) => { const x = x0 + k * 42; if (x > 960) return; ctx.fillStyle = k === errAt ? VCS.rgba(RED, 0.4) : k === ip ? VCS.rgba(AMBER, 0.4) : k < ip ? VCS.rgba(GREEN, 0.12) : th.surface; ctx.fillRect(x, y0, 40, 26); ctx.strokeStyle = th.axis; ctx.strokeRect(x, y0, 40, 26); plot.label(ctx, t, x + 20, y0 + 18, { size: t.length > 3 ? 10 : 12, mono: true, weight: 800, align: 'center' }); });
    }
    function stackBox(ctx, st, x0, y0, err) {
      const th = plot.theme();
      plot.label(ctx, 'call stack', x0, y0 - 6, { size: 12, weight: 800, color: th.muted });
      st.forEach((p, k) => { const y = y0 + (st.length - 1 - k) * 30; ctx.fillStyle = VCS.rgba(k === st.length - 1 && err ? RED : PC[p], k === st.length - 1 ? 0.45 : 0.15); ctx.fillRect(x0, y, 90, 26); plot.label(ctx, p + '()', x0 + 45, y + 18, { size: 13, weight: 800, mono: true, align: 'center', color: PC[p] }); });
    }
    function draw(i, fr, t) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill ${A.ok ? 'g' : ''}">${A.ok ? 'accepted' : 'rejected'}</span><span class="ht-pill b">${A.calls} calls · max depth ${A.depth}</span><span class="ht-pill">LL(1)-grammar version: ${R.llCalls(src)} calls</span>`;
      if (fr.ph === 'rrpg') {
        plot.label(ctx, 'LL(1) grammar', 20, 26, { size: 13, weight: 800, color: RED });
        R.LLG.forEach((s, k) => plot.label(ctx, s, 20, 52 + k * 24, { size: 13, mono: true, color: /^(SL|Z|Y|X) /.test(s) ? th.muted : th.text }));
        plot.label(ctx, 'regular right-part grammar', 20, 270, { size: 13, weight: 800, color: GREEN });
        R.RRPG.forEach((s, k) => plot.label(ctx, s, 20, 294 + k * 22, { size: 13, mono: true, weight: 800, color: GREEN }));
        plot.arrow(ctx, 150, 236, 150, 256, th.muted, { w: 2 });
        const n = Math.ceil(t * R.CODE.length); ctx.save(); ctx.beginPath(); ctx.rect(0, 0, 1000, 30 + n * 19); ctx.clip(); listing(ctx, 520, 30, -1); ctx.restore();
        calc.textContent = 'Y → + T Y | ε becomes the loop “while next = +”, X → * T | ε becomes “if next = *”, and SL/Z become “repeat S() until next ∉ {begin, id}”';
        return;
      }
      if (fr.ph === 'run' || fr.ph === 'error') {
        const run = fr.ph === 'run' ? A : B, ev = run.ev, k = Math.min(ev.length - 1, Math.floor(t * ev.length)), e = ev[k];
        let line = e.line; if (line == null) { for (let j = k; j >= 0; j--) if (ev[j].line != null) { line = ev[j].line; break; } }
        tokens(ctx, run, e.ip, 20, 8, fr.ph === 'error' && e.kind === 'error' ? run.err.at : -1);
        listing(ctx, 24, 64, line, e.kind === 'error');
        stackBox(ctx, e.stack, 480, 80, e.kind === 'error');
        const x0 = 610; plot.label(ctx, 'events', x0, 74, { size: 12, weight: 800, color: th.muted });
        const from = Math.max(0, k - 11);
        ev.slice(from, k + 1).forEach((q, j) => { const s = q.kind === 'call' ? `call ${q.p}()` : q.kind === 'ret' ? `return from ${q.p}` : q.kind === 'read' ? `read ${q.tok}` : q.kind === 'line' ? `line ${q.line + 1}` : q.kind === 'error' ? `ERROR: ${q.msg}` : 'accept'; plot.label(ctx, s, x0, 98 + j * 22, { size: 12, mono: true, weight: from + j === k ? 800 : 500, color: q.kind === 'error' ? RED : q.kind === 'accept' ? GREEN : from + j === k ? AMBER : th.text }); });
        calc.textContent = fr.ph === 'error' && run.err && k === ev.length - 1 ? `“${bad}”: ${run.stack ? '' : ''}${run.err.line ? 'line ' + (run.err.line + 1) + ' of the listing, ' : ''}inside ${e.stack.join(' → ')}: expected ${run.err.expected}, saw “${run.err.saw}” (token ${run.err.at + 1})` : `event ${k + 1}/${ev.length} · lookahead “${run.toks[e.ip]}” · stack ${e.stack.join(' → ') || '(empty)'}`;
        return;
      }
      if (fr.ph === 'tree') {
        const cnt = (n => { let c = 0; (function w(x) { c++; x.kids.forEach(w); })(n); return c; })(A.tree);
        plot.tree(ctx, A.tree, { x: 10, y: 10, w: 980, h: 370 }, { r: 13, size: 10, upto: Math.ceil(t * cnt), color: n => PC[n.label] || GREY, maxDy: 46 });
        calc.textContent = `${cnt} nodes: ${A.calls} procedure activations + ${cnt - A.calls} tokens read; the shape is the derivation tree of the regular right-part grammar`;
        return;
      }
      if (fr.ph === 'writes') {
        const W = A.writes, n = Math.ceil(t * W.length), col = Math.ceil(W.length / 2);
        W.slice(0, n).forEach((w, k) => { const c = Math.floor(k / col), r = k % col, x = 30 + c * 330, y = 40 + r * 30, lhs = w.split(' ')[0]; ctx.fillStyle = VCS.rgba(PC[lhs] || PURPLE, k === n - 1 ? 0.35 : 0.12); ctx.fillRect(x - 6, y - 18, 300, 26); plot.label(ctx, `${String(k + 1).padStart(2)}. ${w}`, x, y, { size: 13, mono: true, weight: 700, color: PC[lhs] || PURPLE }); });
        const x0 = 700; plot.label(ctx, 'why post-order?', x0, 40, { size: 13, weight: 800 });
        ['proc T:', '  P()            ← children first', '  if next = * …', '  write(T → P)   ← then the parent'].forEach((s, k) => plot.label(ctx, s, x0, 66 + k * 20, { size: 11, mono: true }));
        plot.label(ctx, 'read bottom-up, the list is a', x0, 170, { size: 12 }); plot.label(ctx, 'rightmost derivation of the', x0, 188, { size: 12 }); plot.label(ctx, 'original grammar (with SL)', x0, 206, { size: 12 });
        plot.label(ctx, 'last line = root', x0, 240, { size: 13, weight: 800, color: PURPLE });
        calc.textContent = `${W.length} productions; ‘E → E + T’ is written inside the loop after each extra T, rebuilding left-associative structure from iteration`;
        return;
      }
      // compare
      const xs = [1, 2, 3, 4, 5, 6, 7, 8], rr = xs.map(n => R.run('id := ' + Array(n).fill('id').join(' + ') + ' ;').calls), ll = xs.map(n => R.llCalls('id := ' + Array(n).fill('id').join(' + ') + ' ;'));
        const Ax = plot.axes(ctx, { x: 70, y: 20, w: 520, h: 320 }, [0, 9], [0, Math.ceil(Math.max(...ll) / 10) * 10], { xlabel: 'number of terms in id + id + … + id', ylabel: 'procedure calls', xticks: 9, yticks: 5, xfmt: v => (v === 0 || v === 9 ? '' : String(Math.round(v))) });
        const m = Math.max(1, Math.ceil(t * xs.length));
        [[rr, GREEN, 'loops (RRPG)'], [ll, RED, 'tail recursion (LL(1) grammar)']].forEach(([ys, c, nm], j) => { plot.line(ctx, xs.slice(0, m).map((x, k) => [Ax.X(x), Ax.Y(ys[k])]), c, 3); xs.slice(0, m).forEach((x, k) => plot.point(ctx, Ax.X(x), Ax.Y(ys[k]), 'circle', c, 5)); plot.label(ctx, nm, 640, 60 + j * 26, { size: 13, weight: 800, color: c }); });
        plot.label(ctx, `this program: ${A.calls} vs ${R.llCalls(src)} calls`, 640, 130, { size: 13, weight: 800 });
        plot.label(ctx, 'per extra “+ id”:', 640, 170, { size: 12 }); plot.label(ctx, `  loops +${rr[1] - rr[0]} (T, P)`, 640, 190, { size: 12, mono: true, color: GREEN }); plot.label(ctx, `  recursion +${ll[1] - ll[0]} (Y, T, P, X)`, 640, 210, { size: 12, mono: true, color: RED });
        calc.textContent = `n terms: loops use ${rr.join(', ')} calls; tail recursion uses ${ll.join(', ')} — same language, same parse decisions, fewer frames`;
    }
    function render(i, fr, o) { plot.animate(C, o && o.animate, fr.ph === 'run' || fr.ph === 'error' ? 1700 : 1400, tt => draw(i, fr, tt)); }
    const mk = (label, val, w, on) => { ctrl.appendChild(kit.h('span', { class: 'sim-cap' }, label)); const e = kit.h('input', { type: 'text', value: val, style: `width:${w}rem`, 'aria-label': label }); e.addEventListener('change', () => { on(e.value.slice(0, 80)); kit.setFrames(build(), true); }); ctrl.appendChild(e); };
    mk('program', src, 22, v => { src = v || R.SAMPLE; });
    mk('faulty program', bad, 14, v => { bad = v || R.BAD; });
    return { frames: build(), render };
  });
})();
