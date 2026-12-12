/* VisualCS simulation — grid-world MDP: value iteration sweeps, Bellman backup per cell, greedy policy, convergence, and policy iteration */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('mdp-value-iteration', function (kit) {
    const M = VCS.mdp, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const split = kit.h('div', { class: 'pl-split' }); kit.stage.appendChild(split);
    const gridEl = kit.h('div', { class: 'md-grid' }); split.appendChild(gridEl);
    const cvHost = kit.h('div', {}); split.appendChild(cvHost);
    const C = plot.canvas(cvHost, 460, 300, 'Convergence of value iteration');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sliders' }); kit.below.appendChild(ctrl);
    let pid = 'classic', o = { ...M.presets.classic.o }, mode = 'vi', w, R, PI, sel = null;
    const f3 = x => (isFinite(x) ? VCS.fmt(x, 3) : '−∞');
    function load(id) { pid = id; o = { ...M.presets[id].o }; sel = null; }
    function build() {
      w = M.parseWorld(M.presets[pid].rows, o.living);
      if (sel == null) sel = w.cells.findIndex(c => c.start);
      if (mode === 'pi') {
        PI = M.policyIteration(w, o);
        return PI.rounds.map((r, i) => ({ s: 5, r: i, t: `Round ${i + 1}: evaluate π${i}, then improve`, x: `<b>Evaluate</b>: solve U = R + γ·P<sub>π</sub>U exactly for the current policy${r.approx ? ' (this policy never reaches an exit, so it is evaluated with γ = 0.999)' : ''}. <b>Improve</b>: in every cell switch to the action with the best expected next utility. ${r.changed ? `${r.changed} cell${r.changed > 1 ? 's' : ''} changed action, so repeat.` : 'No cell changed: the policy is optimal.'}`, end: i === PI.rounds.length - 1 }));
      }
      R = M.valueIteration(w, o);
      const ks = R.iters <= 40 ? [...Array(R.iters + 1).keys()] : [...new Set([...Array(21).keys(), ...Array.from({ length: 20 }, (_, j) => Math.round(20 + (R.iters - 20) * (j + 1) / 20))])];
      return ks.map((k, j) => {
        const last = j === ks.length - 1, d = k ? R.deltas[k - 1] : null;
        const ch = k ? R.pols[k].filter((a, s) => a !== R.pols[k - 1][s]).length : 0;
        if (k === 0) return { s: 1, k, t: 'Iteration 0: U = 0 everywhere (exits hold their reward)', x: `${M.presets[pid].note} γ = ${o.gamma}, actions succeed with p = ${o.p} and slip to each side with ${VCS.fmt((1 - o.p) / 2, 3)}${o.stay ? '; “stay” always succeeds' : ''}. Living reward ${o.living}. Stop when δ < ${o.gamma < 1 ? `ε(1 − γ)/γ = ${VCS.fmt(R.tol, 5)}` : `ε = ${o.eps}`}.` };
        if (last) return { s: 4, k, t: `Converged after ${R.iters} iterations — greedy policy`, x: `Final δ = ${VCS.fmt(d, 6)} &lt; ${VCS.fmt(R.tol, 6)}. The arrows are π(s) = argmax<sub>a</sub> Σ P(s′|s,a) U(s′). The policy stopped changing at iteration ${R.policyIter}, long before the utilities settled.`, end: true };
        return { s: k === 1 ? 2 : 3, k, t: `Iteration ${k}: δ = ${VCS.fmt(d, 5)}`, x: `Every cell was updated with U<sub>${k}</sub>(s) = R(s) + γ·max<sub>a</sub> Σ P(s′|s,a)·U<sub>${k - 1}</sub>(s′). Largest change δ = ${VCS.fmt(d, 5)}. ${ch ? `${ch} cell${ch > 1 ? 's' : ''} changed greedy action.` : 'No greedy action changed.'} Click a cell to see its backup.` };
      });
    }
    function render(i, f) {
      const U = mode === 'pi' ? PI.rounds[f.r].U : R.hist[f.k], pol = mode === 'pi' ? (PI.rounds[f.r + 1] || { pi: PI.policy }).pi : R.pols[f.k];
      const prevU = mode === 'pi' ? U : R.hist[Math.max(0, f.k - 1)];
      const cs = 96, W = w.W * cs, H = w.H * cs;
      const mx = Math.max(1e-9, ...w.cells.filter(c => !c.wall).map((c, s) => Math.abs(U[w.cells.indexOf(c)]) || 0).filter(isFinite));
      let svg = `<svg viewBox="-2 -2 ${W + 4} ${H + 4}" width="${W + 4}" role="img" aria-label="Grid world utilities and policy">`;
      w.cells.forEach((c, s) => {
        const x = c.x * cs, y = c.y * cs;
        if (c.wall) { svg += `<rect x="${x}" y="${y}" width="${cs}" height="${cs}" fill="#334155"/>`; return; }
        const v = U[s], a = isFinite(v) ? Math.min(1, Math.abs(v) / mx) : 1, col = v >= 0 ? `rgba(22,163,74,${0.08 + 0.5 * a})` : `rgba(220,38,38,${0.08 + 0.5 * a})`;
        svg += `<rect class="md-cell" data-s="${s}" x="${x}" y="${y}" width="${cs}" height="${cs}" fill="${col}" stroke="${s === sel ? '#7c3aed' : 'var(--border-strong)'}" stroke-width="${s === sel ? 4 : 1}"/>`;
        svg += `<text x="${x + cs / 2}" y="${y + (c.term ? cs / 2 + 6 : 30)}" text-anchor="middle" font-size="${c.term ? 20 : 16}" font-weight="800" fill="var(--text)" pointer-events="none">${c.term ? (c.r > 0 ? '+' : '') + c.r : f3(v)}</text>`;
        if (!c.term && pol[s]) svg += `<text x="${x + cs / 2}" y="${y + cs - 18}" text-anchor="middle" font-size="30" font-weight="800" fill="#6d28d9" pointer-events="none">${M.ARROW[pol[s]]}</text>`;
        if (c.start) svg += `<text x="${x + 6}" y="${y + 14}" font-size="11" font-weight="700" fill="var(--muted)" pointer-events="none">start</text>`;
      });
      gridEl.innerHTML = svg + '</svg>';
      gridEl.querySelectorAll('.md-cell').forEach(r => r.addEventListener('click', () => { sel = +r.dataset.s; kit.rerender(); }));
      // convergence plot
      C.clear();
      const th = plot.theme(), ctx = C.ctx;
      if (mode === 'vi') {
        const ys = R.deltas.map(d => Math.log10(Math.max(d, 1e-12))), lo = Math.floor(Math.min(Math.log10(R.tol), ...ys)), hi = Math.ceil(Math.max(0, ...ys));
        const st = Math.max(1, Math.ceil(R.iters / 10)), xm = st * Math.max(1, Math.ceil(R.iters / st));
        const A = plot.axes(ctx, { x: 58, y: 16, w: 380, h: 240 }, [0, xm], [lo, hi], { xlabel: 'iteration', ylabel: 'log₁₀ δ', xticks: xm / st, yticks: hi - lo, fmt: v => VCS.fmt(v, 0) });
        plot.line(ctx, [[A.X(0), A.Y(Math.log10(R.tol))], [A.X(xm), A.Y(Math.log10(R.tol))]], '#dc2626', 1.4, [5, 4]);
        plot.label(ctx, 'stop threshold', A.X(xm) - 4, A.Y(Math.log10(R.tol)) - 6, { color: '#dc2626', align: 'right', size: 11 });
        plot.line(ctx, ys.map((y, k) => [A.X(k + 1), A.Y(y)]), th.tp, 2.4);
        if (f.k > 0) plot.point(ctx, A.X(f.k), A.Y(ys[f.k - 1]), 'circle', '#7c3aed', 6);
        if (R.policyIter > 0) { plot.line(ctx, [[A.X(R.policyIter), A.Y(lo)], [A.X(R.policyIter), A.Y(hi)]], '#16a34a', 1.4, [3, 3]); plot.label(ctx, 'policy final', A.X(R.policyIter) + 4, A.Y(hi) + 14, { color: '#16a34a', size: 11 }); }
      } else {
        const ch = PI.rounds.map(r => r.changed), n = ch.length;
        const A = plot.axes(ctx, { x: 58, y: 16, w: 380, h: 240 }, [0, n + 1], [0, Math.max(1, ...ch)], { xlabel: 'policy-iteration round', ylabel: 'cells changed', xticks: n + 1, yticks: Math.max(1, ...ch), fmt: v => VCS.fmt(v, 0) });
        ch.forEach((c, k) => { ctx.fillStyle = k === f.r ? '#7c3aed' : VCS.rgba(th.tp, 0.5); const x0 = A.X(k + 1) - 14; ctx.fillRect(x0, A.Y(c), 28, A.Y(0) - A.Y(c)); });
      }
      // Bellman backup for the selected cell
      const c = w.cells[sel];
      let txt;
      if (!c || c.wall) txt = 'Click a cell to see its Bellman backup.';
      else if (c.term) txt = `Exit cell: utility is fixed at its reward ${c.r}.`;
      else {
        const qs = M.actions(o).map(a => [a, M.T(w, sel, a, o.p), M.qval(w, prevU, sel, a, o)]), best = Math.max(...qs.map(q => q[2]));
        const nm = t => `(${w.cells[t].x},${w.cells[t].y})`;
        txt = `${mode === 'pi' ? 'Improvement step' : `Backup for cell (${c.x},${c.y}) using U${f.k ? '_' + (f.k - 1) : '₀'}`}:\n` + qs.map(([a, tr, q]) => `  ${a.padEnd(4)} ${tr.map(([t, p]) => `${VCS.fmt(p, 2)}·U${nm(t)}`).join(' + ')} = ${f3(q)}${Math.abs(q - best) < 1e-9 ? '  ← max' : ''}`).join('\n') + (mode === 'vi' ? `\n  U = R + γ·max = ${o.living} + ${o.gamma}·${f3(best)} = ${f3(o.living + o.gamma * best)}` : '');
      }
      calc.textContent = txt;
      const startS = w.cells.findIndex(x => x.start);
      head.innerHTML = `<span class="ht-pill">${mode === 'vi' ? 'Value iteration' : 'Policy iteration'}</span><span class="ht-pill">γ = ${o.gamma}</span><span class="ht-pill">p = ${o.p}</span><span class="ht-pill">living ${o.living}</span>${mode === 'vi' ? `<span class="ht-pill b">iteration ${f.k} / ${R.iters}</span>` : `<span class="ht-pill b">round ${f.r + 1} / ${PI.rounds.length}</span>`}<span class="ht-pill g">U(start) = ${f3(U[startS])}</span>`;
    }
    kit.caption('Method');
    const mb = {};
    const setMode = m => { mode = m; Object.entries(mb).forEach(([k, b]) => b.classList.toggle('on', k === m)); kit.setFrames(build(), false); };
    mb.vi = kit.button('Value iteration', () => setMode('vi'));
    mb.pi = kit.button('Policy iteration', () => setMode('pi'));
    mb.vi.classList.add('on');
    kit.caption('World');
    const pb = {};
    Object.entries(M.presets).forEach(([id, p]) => { pb[id] = kit.button(p.name, () => { load(id); Object.values(pb).forEach(b => b.classList.toggle('on', b === pb[id])); drawSliders(); kit.setFrames(build(), false); }); });
    pb.classic.classList.add('on');
    function drawSliders() {
      ctrl.innerHTML = '';
      const jump = () => { kit.setFrames(build(), false); kit.goTo(kit.stepper.frames.length - 1); };
      kit.slider(ctrl, 'discount γ', 0, 1, 0.01, o.gamma, v => { o.gamma = v; jump(); });
      kit.slider(ctrl, 'success probability p', 0.4, 1, 0.05, o.p, v => { o.p = v; jump(); });
      kit.slider(ctrl, 'living reward', -2, 0.5, 0.01, o.living, v => { o.living = v; jump(); });
    }
    drawSliders();
    return { frames: build(), render };
  });
})();
