/* VisualCS simulation — the CSE machine: control structures, the machine stepping rule by rule (control, stack, current environment), the environment tree and the rule histogram (all animated, with a step slider) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('cse-machine', function (kit) {
    const R = VCS.rpal, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'The CSE machine executing a program: control, stack and environments at every step');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const ctrl2 = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl2);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    let src = R.PROGRAMS.fact, P, err, manual = null, last = null;
    const icol = s => (/^λ/.test(s) || /^\[λ/.test(s) ? PURPLE : /^η|^\[η/.test(s) ? RED : /^e\d+$/.test(s) ? GREEN : /^δ|^β$/.test(s) ? AMBER : /^γ$|^τ/.test(s) ? BLUE : GREY);
    function build() {
      err = null; manual = null; try { P = R.pipeline(src); if (P.err) err = P.err; } catch (e) { err = e.message; P = null; }
      if (!P || !P.run) return [{ s: 0, ph: 'err', t: 'Cannot run', x: err || 'error', end: true }];
      const n = P.run.steps.length, a = Math.floor(n / 3), b = Math.floor((2 * n) / 3);
      if (slider) { slider.max = n - 1; slider.value = 0; }
      return [
        { s: 0, ph: 'delta', t: `${P.deltas.length} control structures`, x: 'The standardized tree is listed in pre-order. Each λ body and each branch of a conditional becomes its own control structure δk; the λ item remembers k and its variable.' },
        { s: 1, ph: 'run', from: 0, to: a, t: `Steps 0–${a}: start up`, x: 'Initially the control holds e0 followed by δ0 and the stack holds e0. The rightmost control item is always the next to be processed (highlighted).' },
        { s: 3, ph: 'run', from: a, to: b, t: `Steps ${a}–${b}: calls and environments`, x: 'Applying a closure creates a new environment (child of the closure’s environment), puts its marker on control and stack and loads the body δ.' },
        { s: 5, ph: 'run', from: b, to: n - 1, t: `Steps ${b}–${n - 1}: unwinding`, x: 'When an environment marker reaches the top of control, the value above it on the stack is kept, the marker is removed and the previous environment becomes current.' },
        { s: 3, ph: 'env', t: `Environment tree: ${P.run.envs} environments`, x: 'Each environment points to the environment of the closure that was applied — not to the caller. That is lexical scoping.' },
        { s: 5, ph: 'hist', t: `Result: ${P.run.out.length ? 'printed ' + P.run.out.join(' ') : R.show(P.run.result)}`, x: 'How often each rule fired. Recursive programs use rules 12 (Y* makes η) and 13 (η unfolds once per call).', end: true }
      ];
    }
    function cells(ctx, items, y, label, hiRight, maxN = 16) {
      const th = plot.theme(), show = items.slice(-maxN), cut = items.length - show.length;
      plot.label(ctx, label, 20, y - 12, { size: 12, weight: 800, color: th.muted });
      let x = 980;
      for (let j = show.length - 1; j >= 0; j--) {
        const s = show[j]; ctx.font = '800 12px ui-monospace, Consolas, monospace'; const w = Math.max(30, ctx.measureText(s).width + 12); x -= w + 4;
        const top = j === show.length - 1 && hiRight, c = icol(s);
        ctx.fillStyle = VCS.rgba(top ? RED : c, top ? 0.2 : 0.12); ctx.fillRect(x, y, w, 30); ctx.strokeStyle = top ? RED : c; ctx.lineWidth = top ? 2.5 : 1; ctx.strokeRect(x, y, w, 30);
        plot.label(ctx, s, x + w / 2, y + 20, { size: 12, mono: true, weight: 800, align: 'center', color: top ? RED : c === GREY ? th.text : c });
        if (x < 60) { plot.label(ctx, `… +${j + cut}`, 20, y + 20, { size: 12, weight: 800, color: th.muted }); break; }
      }
      if (!items.length) plot.label(ctx, '(empty)', 960, y + 20, { size: 12, align: 'right', color: th.muted });
    }
    function drawStep(ctx, k) {
      const th = plot.theme(), st = P.run.steps[k], prev = P.run.steps[Math.max(0, k - 1)];
      plot.label(ctx, `step ${k} / ${P.run.steps.length - 1}`, 20, 30, { size: 14, weight: 800 });
      if (st.rule) { ctx.fillStyle = VCS.rgba(PURPLE, 0.15); ctx.fillRect(150, 12, 520, 26); plot.label(ctx, `rule ${st.rule}: ${R.CSE_RULES[st.rule]}`, 160, 30, { size: 13, weight: 800, color: PURPLE }); }
      plot.label(ctx, `current environment e${st.env}`, 980, 30, { size: 13, weight: 800, align: 'right', color: GREEN });
      cells(ctx, prev.C, 70, 'CONTROL before (pop from the right →)', k > 0);
      cells(ctx, st.C, 140, 'CONTROL after', false);
      cells(ctx, st.S, 230, 'STACK (top at the right)', false);
      ctx.fillStyle = VCS.rgba(AMBER, 0.1); ctx.fillRect(20, 290, 960, 40);
      plot.label(ctx, st.note, 30, 316, { size: 14, mono: true, weight: 800, color: AMBER });
      const outs = P.run.steps.slice(0, k + 1).filter(s => /^Print/.test(s.note)).length;
      plot.label(ctx, `output so far: ${P.run.out.slice(0, outs).join(' ') || '—'}`, 30, 366, { size: 13, mono: true, weight: 800, color: th.muted });
      calc.textContent = `rule ${st.rule}: ${st.note}`;
    }
    function draw(i, fr, t) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.ph === 'err') { head.innerHTML = '<span class="ht-pill r">error</span>'; plot.label(ctx, fr.x, 30, 200, { size: 15, weight: 800, color: RED }); calc.textContent = 'fix the program'; return; }
      head.innerHTML = `<span class="ht-pill">${P.deltas.length} δ</span><span class="ht-pill b">${P.run.steps.length - 1} steps</span><span class="ht-pill">${P.run.envs} environments</span><span class="ht-pill g">${P.run.out.length ? 'prints ' + P.run.out.join(' ') : 'value ' + R.show(P.run.result)}</span>`;
      if (manual != null && (fr.ph === 'run')) { drawStep(ctx, manual); return; }
      if (fr.ph === 'delta') {
        const n = Math.ceil(t * P.deltas.length);
        P.deltas.slice(0, n).forEach((d, j) => {
          const y = 24 + j * Math.min(58, 360 / P.deltas.length); plot.label(ctx, `δ${d.k}`, 30, y + 22, { size: 16, mono: true, weight: 800, color: AMBER });
          let x = 80; d.items.forEach(it => { const s = R.showItem(it); ctx.font = '800 12px ui-monospace, Consolas, monospace'; const w = Math.max(30, ctx.measureText(s).width + 12); const c = icol(s); ctx.fillStyle = VCS.rgba(c, 0.12); ctx.fillRect(x, y + 4, w, 28); ctx.strokeStyle = c; ctx.strokeRect(x, y + 4, w, 28); plot.label(ctx, s, x + w / 2, y + 23, { size: 12, mono: true, weight: 800, align: 'center', color: c === GREY ? th.text : c }); x += w + 4; });
        });
        calc.textContent = 'λk^x = closure code for δk with parameter x · δT δE β = conditional · γ = apply · τn = tuple of n';
        return;
      }
      if (fr.ph === 'run') { const k = Math.round(fr.from + t * (fr.to - fr.from)); slider.value = k; drawStep(ctx, k); return; }
      if (fr.ph === 'env') {
        const E = R.envTree(P.run), byId = new Map(E.map(e => [e.id, { label: 'e' + e.id, binds: e.binds, kids: [] }]));
        E.forEach(e => { if (e.parent != null) byId.get(e.parent).kids.push(byId.get(e.id)); });
        plot.tree(ctx, byId.get(0), { x: 30, y: 24, w: 940, h: 330 }, { r: 16, upto: Math.ceil(t * E.length), color: n => (n.label === 'e0' ? GREY : GREEN), sub: n => n.binds.replace(/\[.*?\]/g, m => m.replace(/ e\d+\]/, ']')).slice(0, 22), maxDy: 56 });
        calc.textContent = 'sub-labels show each environment’s bindings; siblings share a parent because the same closure was applied more than once';
        return;
      }
      const rc = R.ruleCount(P.run.steps), mx = Math.max(...Object.values(rc));
      for (let r = 1; r <= 13; r++) {
        const v = rc[r] || 0, x = 40 + (r - 1) * 72, h = (v / mx) * 250 * Math.min(1, t * 1.3);
        ctx.fillStyle = VCS.rgba(r >= 12 ? RED : r === 4 || r === 11 ? GREEN : r === 5 ? AMBER : BLUE, 0.75); ctx.fillRect(x, 320 - h, 50, h);
        plot.label(ctx, String(v), x + 25, 314 - h, { size: 12, mono: true, weight: 800, align: 'center' });
        plot.label(ctx, 'r' + r, x + 25, 340, { size: 12, weight: 800, align: 'center' });
        plot.label(ctx, R.CSE_RULES[r].split(' ')[0] + ' ' + (R.CSE_RULES[r].split(' ')[1] || ''), x + 25, 360, { size: 9, align: 'center', color: th.muted });
      }
      calc.textContent = `${P.run.steps.length - 1} rule applications; result ${P.run.out.length ? 'printed ' + P.run.out.join(' ') : R.show(P.run.result)}`;
    }
    function render(i, fr, o) { if (!last || last[0] !== i) manual = null; last = [i, fr]; plot.animate(C, o && o.animate && manual == null, fr.ph === 'run' ? 1700 : 1300, tt => draw(i, fr, tt)); }
    Object.entries({ factorial: 'fact', and: 'and', within: 'within', '@': 'at', where: 'where', tuple: 'tuple' }).forEach(([lab, k]) => { const b = kit.h('button', { class: 'btn btn-sm', type: 'button' }, lab); b.addEventListener('click', () => { src = R.PROGRAMS[k]; inp.value = src; kit.setFrames(build(), true); }); ctrl.appendChild(b); });
    ctrl.appendChild(kit.h('span', { class: 'sim-cap' }, 'program'));
    const inp = kit.h('input', { type: 'text', value: src, style: 'width:26rem', 'aria-label': 'RPAL program' }); ctrl.appendChild(inp);
    inp.addEventListener('change', () => { src = inp.value.slice(0, 160) || R.PROGRAMS.fact; kit.setFrames(build(), true); });
    ctrl2.appendChild(kit.h('span', { class: 'sim-cap' }, 'machine step'));
    var slider = kit.h('input', { type: 'range', min: 0, max: 1, step: 1, value: 0, 'aria-label': 'Machine step', style: 'width:22rem' }); ctrl2.appendChild(slider);
    slider.addEventListener('input', () => { manual = +slider.value; if (last && last[1].ph === 'run') { C.clear(); draw(last[0], last[1], 1); } });
    const frames = build();
    return { frames, render };
  });
})();
