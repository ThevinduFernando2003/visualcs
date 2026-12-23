/* VisualCS simulation — relationships and self-evaluation: the five cornerstones, conflict cases placed on the Thomas–Kilmann grid, a Johari window built from adjective choices, the Johari area model with a self-disclosure slider, SMART checks of three goals, and progress against a baseline (all from VCS.relself) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('relationships-self-evaluation', function (kit) {
    const R = VCS.relself, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Relationships outward, evaluation inward');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#475569';
    const SC = { Competing: RED, Collaborating: GREEN, Compromising: AMBER, Avoiding: SLATE, Accommodating: BLUE };
    let o = 0.3;
    const S0 = 0.6, j = R.johari();
    function build() {
      const p = R.panes(S0, o), f = [{ s: 1, ph: 'corner', t: 'Five cornerstones of strong relationships', x: 'Trust is the foundation: honesty and integrity, keeping promises, confidentiality and being dependable. Respect, honesty, communication and empathy complete it.' }];
      R.CASES.forEach(([d, a, c], k) => f.push({ s: 2, ph: 'tki', k, t: `“${d}” → ${R.conflictStyle(a, c)}`, x: `${R.conflictStyle(a, c)}: ${R.STYLES[R.conflictStyle(a, c)]}. Styles come from how assertive (own goals) and how cooperative (their goals) a response is.` }));
      f.push({ s: 4, ph: 'johari', t: `Johari window: open ${j.open.length}, blind ${j.blind.length}, hidden ${j.hidden.length}, unknown ${j.unknown.length}`, x: 'Traits chosen by both you and your peers are open; chosen only by peers they are blind; only by you, hidden; by neither, unknown.' });
      f.push({ s: 4, ph: 'area', t: `Others know ${Math.round(o * 100)}% of you → open area ${(p.open * 100).toFixed(0)}%`, x: 'Self-disclosure lets others know more of you and shrinks the hidden pane; asking for feedback shrinks the blind pane. Move the slider.' });
      R.GOALS.forEach((g, k) => f.push({ s: 5, ph: 'smart', k, t: `SMART check: “${g}”`, x: Object.values(R.smart(g)).every(Boolean) ? 'All five letters pass: a goal you can act on and measure.' : `Missing: ${Object.entries(R.smart(g)).filter(e => !e[1]).map(e => e[0]).join(', ')}. Rewrite it until every letter passes.` }));
      f.push({ s: 3, ph: 'prog', t: `Progress = (7 − 4)/(8 − 4) = ${(R.progress(4, 7, 8) * 100).toFixed(0)}%`, x: 'Self-evaluation compares a “before” situation with now. Measuring against a baseline and target turns reflection into evidence of improvement.', end: true });
      return f;
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), p = R.panes(S0, o);
      head.innerHTML = `<span class="ht-pill">open ${j.open.length} · blind ${j.blind.length}</span><span class="ht-pill b">others know ${Math.round(o * 100)}%</span><span class="ht-pill g">progress ${(R.progress(4, 7, 8) * 100).toFixed(0)}%</span>`;
      if (fr.ph === 'corner') {
        const cols = [PURPLE, BLUE, GREEN, AMBER, RED];
        R.CORNERSTONES.forEach(([n, d], k) => { const x = 40 + k * 188; ctx.save(); ctx.fillStyle = VCS.rgba(cols[k], 0.75); ctx.fillRect(x, 120, 168, 200); ctx.restore(); plot.label(ctx, n, x + 84, 150, { size: 15, weight: 800, align: 'center', color: '#fff' }); const words = d.split(' '); let line = '', ly = 180; words.forEach(w => { if ((line + w).length > 20) { plot.label(ctx, line, x + 84, ly, { size: 11, align: 'center', color: '#fff' }); line = ''; ly += 17; } line += w + ' '; }); plot.label(ctx, line, x + 84, ly, { size: 11, align: 'center', color: '#fff' }); });
        ctx.save(); ctx.fillStyle = VCS.rgba(SLATE, 0.8); ctx.fillRect(40, 330, 920, 40); ctx.beginPath(); ctx.moveTo(40, 110); ctx.lineTo(500, 40); ctx.lineTo(960, 110); ctx.closePath(); ctx.fill(); ctx.restore();
        plot.label(ctx, 'Strong relationship', 500, 96, { size: 15, weight: 800, align: 'center', color: '#fff' }); plot.label(ctx, 'continuous effort: time, attention, nurturing', 500, 356, { size: 13, weight: 700, align: 'center', color: '#fff' });
        calc.textContent = 'Types: friendships · romantic · family · professional'; return;
      }
      if (fr.ph === 'tki') {
        const X = a => 120 + a * 560, Y = c => 360 - c * 320;
        plot.line(ctx, [[120, 360], [680, 360]], th.axis, 1.5); plot.line(ctx, [[120, 360], [120, 40]], th.axis, 1.5);
        plot.label(ctx, 'assertiveness (own goals) →', 680, 384, { size: 12, align: 'right', color: th.muted }); plot.label(ctx, 'cooperativeness (their goals) ↑', 130, 34, { size: 12, color: th.muted });
        [['Competing', 0.85, 0.12], ['Collaborating', 0.85, 0.88], ['Compromising', 0.5, 0.5], ['Avoiding', 0.12, 0.12], ['Accommodating', 0.12, 0.88]].forEach(([n, a, c]) => plot.label(ctx, n, X(a), Y(c) - 18, { size: 13, weight: 800, align: 'center', color: VCS.rgba(SC[n], 0.6) }));
        R.CASES.forEach(([d, a, c], k) => { if (k > fr.k) return; const n = R.conflictStyle(a, c), on = k === fr.k; plot.point(ctx, X(a), Y(c), 'circle', SC[n], on ? 10 : 6); });
        const [d, a, c] = R.CASES[fr.k], col = SC[R.conflictStyle(a, c)]; let ln = '', ly = 150; `“${d}”`.split(' ').forEach(w => { if ((ln + w).length > 26) { plot.label(ctx, ln, 720, ly, { size: 13, weight: 800, color: col }); ln = ''; ly += 20; } ln += w + ' '; }); plot.label(ctx, ln, 720, ly, { size: 13, weight: 800, color: col }); plot.label(ctx, `→ ${R.conflictStyle(a, c)}`, 720, ly + 32, { size: 15, weight: 800, color: col });
        calc.textContent = `assertiveness ${a}, cooperativeness ${c} → ${R.conflictStyle(a, c)} (${R.STYLES[R.conflictStyle(a, c)]})`; return;
      }
      if (fr.ph === 'johari') {
        const pane = (x, y, t, list, c, sub) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.14); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.fillRect(x, y, 380, 150); ctx.strokeRect(x, y, 380, 150); ctx.restore(); plot.label(ctx, t, x + 190, y + 28, { size: 15, weight: 800, align: 'center', color: c }); plot.label(ctx, sub, x + 190, y + 48, { size: 11, align: 'center', color: th.muted }); plot.label(ctx, list.join(', ') || '—', x + 190, y + 90, { size: 13, weight: 700, align: 'center' }); };
        pane(110, 40, 'Open', j.open, GREEN, 'known to self and others'); pane(510, 40, 'Blind', j.blind, RED, 'known to others, not self'); pane(110, 200, 'Hidden', j.hidden, AMBER, 'known to self, not others'); pane(510, 200, 'Unknown', j.unknown, SLATE, 'known to neither');
        plot.label(ctx, 'known to self', 300, 30, { size: 11.5, align: 'center', color: th.muted }); plot.label(ctx, 'not known to self', 700, 30, { size: 11.5, align: 'center', color: th.muted });
        calc.textContent = `self: ${R.SELF.join(', ')} · peers: ${R.PEERS.join(', ')}`; return;
      }
      if (fr.ph === 'area') {
        const x0 = 250, y0 = 40, W = 500, H = 320, xs = x0 + S0 * W, ys = y0 + o * H;
        [[x0, y0, xs - x0, ys - y0, GREEN, 'Open', p.open], [xs, y0, x0 + W - xs, ys - y0, RED, 'Blind', p.blind], [x0, ys, xs - x0, y0 + H - ys, AMBER, 'Hidden', p.hidden], [xs, ys, x0 + W - xs, y0 + H - ys, SLATE, 'Unknown', p.unknown]].forEach(([x, y, w, h, c, n, v]) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.25); ctx.strokeStyle = c; ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h); ctx.restore(); if (h > 24) plot.label(ctx, `${n} ${(v * 100).toFixed(0)}%`, x + w / 2, y + h / 2 + 5, { size: 13.5, weight: 800, align: 'center', color: c }); });
        plot.label(ctx, `self-knowledge ${S0 * 100}% (feedback moves this edge →)`, x0, y0 + H + 22, { size: 11.5, color: th.muted }); plot.label(ctx, 'disclosure ↓', x0 - 10, ys, { size: 11.5, align: 'right', color: th.muted });
        calc.textContent = `open = s·o = ${S0} × ${o} = ${p.open.toFixed(2)} · hidden = s(1 − o) = ${p.hidden.toFixed(2)} · blind = (1 − s)o = ${p.blind.toFixed(2)}`; return;
      }
      if (fr.ph === 'smart') {
        const g = R.GOALS[fr.k], sm = R.smart(g);
        plot.label(ctx, `“${g}”`, 500, 70, { size: 15, weight: 800, align: 'center' });
        Object.entries(sm).forEach(([n, ok], q) => { const x = 60 + q * 184; ctx.save(); ctx.fillStyle = VCS.rgba(ok ? GREEN : RED, 0.7); ctx.fillRect(x, 150, 168, 130); ctx.restore(); plot.label(ctx, n[0], x + 84, 205, { size: 34, weight: 800, align: 'center', color: '#fff' }); plot.label(ctx, n, x + 84, 240, { size: 13, weight: 700, align: 'center', color: '#fff' }); plot.label(ctx, ok ? '✓' : '✗', x + 84, 266, { size: 16, weight: 800, align: 'center', color: '#fff' }); });
        calc.textContent = `${Object.values(sm).filter(Boolean).length}/5 letters pass`; return;
      }
      const X = v => 120 + v / 10 * 760;
      plot.line(ctx, [[120, 220], [880, 220]], th.axis, 2); for (let v = 0; v <= 10; v++) plot.label(ctx, String(v), X(v), 246, { size: 11, align: 'center', color: th.muted });
      ctx.save(); ctx.fillStyle = VCS.rgba(GREEN, 0.5); ctx.fillRect(X(4), 190, X(7) - X(4), 30); ctx.fillStyle = VCS.rgba(SLATE, 0.15); ctx.fillRect(X(7), 190, X(8) - X(7), 30); ctx.restore();
      [[4, 'baseline (before)', SLATE], [7, 'now', GREEN], [8, 'target', PURPLE]].forEach(([v, n, c], k) => { plot.point(ctx, X(v), 220, 'circle', c, 9); plot.label(ctx, `${n}: ${v}`, X(v), k === 1 ? 170 : 290, { size: 13, weight: 800, align: 'center', color: c }); });
      plot.label(ctx, 'presentation feedback score (out of 10)', 500, 340, { size: 12.5, align: 'center', color: th.muted });
      calc.textContent = `progress = (7 − 4)/(8 − 4) = ${R.progress(4, 7, 8)} → ${(R.progress(4, 7, 8) * 100).toFixed(0)}% of the way to the target`;
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'self-disclosure (others know)', 0.1, 0.9, 0.05, o, v => { o = Math.round(v * 100) / 100; kit.setFrames(build(), true); }, v => `${Math.round(v * 100)}%`);
    return { frames: build(), render };
  });
})();
