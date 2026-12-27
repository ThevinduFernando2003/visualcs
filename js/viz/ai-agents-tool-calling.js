/* VisualCS simulation — an AI agent with tool calling: tool schemas, a live loop where a scripted policy requests calls and real tool code returns results (including parallel calls and a mistyped-SKU error with recovery), context tokens per call, and plan success against length for a per-step success rate and retries (sliders: step success p, retries), from VCS.adapt */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('ai-agents-tool-calling', function (kit) {
    const A = VCS.adapt, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 440, 'Agent loop');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#64748b';
    const RUN = A.run(), TYPO = A.run({ typo: true });
    let p = 0.9, retries = 1;
    const short = o => JSON.stringify(o).replace(/"/g, '').replace(/,/g, ', ');
    function build() {
      const f = [];
      f.push({ s: 0, kind: 'tools', t: 'tools offered to the model: ' + A.TOOLS.map(t => `${t.name}(${Object.keys(t.params).join(', ')})`).join(' · '), x: 'The model only sees names, descriptions and parameter schemas; the code behind them stays in your application.' });
      RUN.steps.forEach((s, j) => f.push({ s: j === 0 ? 1 : 2, kind: 'loop', run: RUN, upto: j, t: s.act.final ? `call ${j + 1}: final answer → ${s.act.final}` : `call ${j + 1} (≈ ${s.ctx} tokens in): ${s.act.calls.map(c => `${c.name}(${short(c.args)})`).join(' + ')} → ${s.results.map(r => short(r.out)).join(' · ')}`, x: s.act.thought }));
      const e = TYPO.steps.findIndex(s => s.results.some(r => r.out.error));
      [e, e + 1].forEach((j, q) => f.push({ s: 3, kind: 'loop', run: TYPO, upto: j, t: q === 0 ? `call ${j + 1}: get_price(LAMP2) → error: unknown sku LAMP2 (DESK-1 succeeded)` : `call ${j + 1}: retry get_price(LAMP-2) → 24.5; the run finishes in ${TYPO.steps.length} calls with the same answer`, x: q === 0 ? 'The error goes back as an observation instead of crashing the loop.' : TYPO.steps[j].act.thought }));
      f.push({ s: 4, kind: 'tokens', t: `input tokens per call: ${RUN.steps.map(s => s.ctx).join(', ')} → total ${RUN.inTok} (with the typo: ${TYPO.steps.map(s => s.ctx).join(', ')} → ${TYPO.inTok})`, x: 'Every call resends the whole history, so cost grows faster than the number of steps.' });
      f.push({ s: 5, kind: 'rel', t: `p = ${p.toFixed(2)} per step: 5 steps ${A.reliability(p, 5).toFixed(3)}, 10 steps ${A.reliability(p, 10).toFixed(3)} · with ${retries} retr${retries === 1 ? 'y' : 'ies'}: ${A.reliability(p, 5, retries).toFixed(3)}, ${A.reliability(p, 10, retries).toFixed(3)}`, x: 'Small per-step failure rates compound; retries and shorter plans pull success back up.', end: true });
      return f;
    }
    function bubble(ctx, th, x, y, w, col, title, body) {
      ctx.fillStyle = VCS.rgba(col, 0.12); ctx.fillRect(x, y, w, 38); ctx.fillStyle = col; ctx.fillRect(x, y, 4, 38);
      plot.label(ctx, title, x + 12, y + 15, { size: 11, weight: 800, color: col });
      plot.label(ctx, body.length > 74 ? body.slice(0, 72) + '…' : body, x + 12, y + 31, { size: 11, mono: true, color: th.text });
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'tools') {
        A.TOOLS.forEach((t, j) => { const x = 30 + (j % 2) * 480, y = 50 + Math.floor(j / 2) * 170; ctx.fillStyle = VCS.rgba(BLUE, 0.1); ctx.fillRect(x, y, 450, 145); ctx.strokeStyle = BLUE; ctx.lineWidth = 1.5; ctx.strokeRect(x, y, 450, 145);
          plot.label(ctx, '{', x + 14, y + 26, { size: 13, mono: true, color: th.muted }); plot.label(ctx, `"name": "${t.name}",`, x + 30, y + 48, { size: 13, mono: true, weight: 800, color: BLUE }); plot.label(ctx, `"description": "${t.desc}",`, x + 30, y + 72, { size: 12, mono: true, color: th.text }); plot.label(ctx, `"parameters": { ${Object.entries(t.params).map(([k, v]) => `"${k}": ${v}`).join(', ')} }`, x + 30, y + 96, { size: 12, mono: true, color: PURPLE }); plot.label(ctx, '}', x + 14, y + 124, { size: 13, mono: true, color: th.muted }); });
        head.innerHTML = '<span class="ht-pill">TOOLS</span><span class="ht-pill b">4 schemas</span>';
      } else if (fr.kind === 'loop') {
        const run = fr.run, msgs = [['user', SLATE, 'What does order 7 cost in euros?']];
        run.steps.slice(0, fr.upto + 1).forEach(s => { if (s.act.final) msgs.push(['assistant → answer', GREEN, s.act.final]); else { msgs.push(['assistant → tool calls', PURPLE, s.act.calls.map(c => `${c.name}(${short(c.args)})`).join('  ')]); s.results.forEach(r => msgs.push([`tool: ${r.name}`, r.out.error ? RED : BLUE, short(r.out)])); } });
        const shown = msgs.slice(-9); if (msgs.length > 9) plot.label(ctx, `… ${msgs.length - 9} earlier messages`, 30, 22, { size: 11, color: th.muted });
        shown.forEach(([tl, c, b], j) => bubble(ctx, th, 30, 30 + j * 44, 600, c, tl, b));
        const X0 = 680; plot.label(ctx, 'context per model call', X0, 40, { size: 13, weight: 800, color: th.text });
        run.steps.slice(0, fr.upto + 1).forEach((s, j) => { const y = 60 + j * 52; ctx.fillStyle = VCS.rgba(j === fr.upto ? AMBER : SLATE, 0.5); ctx.fillRect(X0, y, s.ctx / 650 * 280, 34); plot.label(ctx, `call ${j + 1}: ${s.ctx}`, X0 + 6, y + 22, { size: 12, weight: 800, mono: true, color: th.text }); });
        const cur = run.steps[fr.upto];
        head.innerHTML = `<span class="ht-pill">${fr.s === 3 ? 'RECOVER' : 'LOOP'}</span><span class="ht-pill b">call ${fr.upto + 1}</span>` + (cur.act.calls && cur.act.calls.length > 1 ? '<span class="ht-pill g">parallel</span>' : '') + (cur.results.some(r => r.out.error) ? '<span class="ht-pill r">error</span>' : '') + (cur.act.final ? '<span class="ht-pill g">answer</span>' : '');
      } else if (fr.kind === 'tokens') {
        const bx = { x: 80, y: 40, w: 760, h: 320 }, Y = v => bx.y + bx.h - v / 2000 * bx.h, X = n => bx.x + (n - 0.5) / 6 * bx.w;
        [0, 500, 1000, 1500, 2000].forEach(v => { plot.line(ctx, [[bx.x, Y(v)], [bx.x + bx.w, Y(v)]], th.grid, 1); plot.label(ctx, String(v), bx.x - 6, Y(v) + 4, { size: 11, align: 'right', color: th.muted }); });
        [[RUN, GREEN, -22], [TYPO, RED, 4]].forEach(([r, c, dx]) => { let cum = 0; const pts = []; r.steps.forEach((s, j) => { ctx.fillStyle = VCS.rgba(c, 0.45); ctx.fillRect(X(j + 1) + dx, Y(s.ctx), 18, Y(0) - Y(s.ctx)); cum += s.ctx; pts.push([X(j + 1) + dx + 9, Y(cum)]); }); plot.line(ctx, pts, c, 2.5); pts.forEach(([x, y]) => plot.circle(ctx, x, y, 4, c, { fill: true })); });
        for (let n = 1; n <= 6; n++) plot.label(ctx, `call ${n}`, X(n), bx.y + bx.h + 16, { size: 11, align: 'center', color: th.muted });
        plot.label(ctx, `bars: tokens in per call · lines: running total`, 860, 60, { size: 11, color: th.muted, align: 'right' });
        plot.label(ctx, `clean run ${RUN.inTok}`, 860, 90, { size: 13, weight: 800, color: GREEN, align: 'right' }); plot.label(ctx, `with typo ${TYPO.inTok}`, 860, 114, { size: 13, weight: 800, color: RED, align: 'right' });
        head.innerHTML = '<span class="ht-pill">COST</span>';
      } else {
        const bx = { x: 80, y: 40, w: 640, h: 320 }, X = n => bx.x + (n - 1) / 19 * bx.w, Y = v => bx.y + bx.h - v * bx.h;
        [0, 0.25, 0.5, 0.75, 1].forEach(v => { plot.line(ctx, [[bx.x, Y(v)], [bx.x + bx.w, Y(v)]], th.grid, 1); plot.label(ctx, v.toFixed(2), bx.x - 6, Y(v) + 4, { size: 11, align: 'right', color: th.muted }); });
        [1, 5, 10, 15, 20].forEach(n => plot.label(ctx, String(n), X(n), bx.y + bx.h + 16, { size: 11, align: 'center', color: th.muted }));
        plot.label(ctx, 'steps in the plan', bx.x + bx.w / 2, bx.y + bx.h + 34, { size: 12, align: 'center', color: th.muted });
        const cols = [RED, AMBER, GREEN, BLUE];
        for (let r = 0; r <= 3; r++) { const pts = []; for (let n = 1; n <= 20; n++) pts.push([X(n), Y(A.reliability(p, n, r))]); plot.line(ctx, pts, cols[r], r === retries ? 4 : 1.5, r === retries ? null : [5, 4]); plot.label(ctx, `${r} retr${r === 1 ? 'y' : 'ies'}: 10 steps → ${A.reliability(p, 10, r).toFixed(3)}`, 740, 80 + r * 28, { size: 13, weight: r === retries ? 800 : 400, color: cols[r] }); }
        plot.line(ctx, [[X(5), bx.y], [X(5), bx.y + bx.h]], th.muted, 1, [3, 3]); plot.label(ctx, 'order-7 task: 5 calls', X(5) + 4, bx.y + 12, { size: 11, color: th.muted });
        head.innerHTML = `<span class="ht-pill">RELIABILITY</span><span class="ht-pill b">p = ${p.toFixed(2)}</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'step success p', 0.5, 0.99, 0.01, p, v => { p = Math.round(v * 100) / 100; kit.setFrames(build(), true); }, v => (Math.round(v * 100) / 100).toFixed(2));
    kit.slider(ctrl, 'retries per step', 0, 3, 1, retries, v => { retries = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
