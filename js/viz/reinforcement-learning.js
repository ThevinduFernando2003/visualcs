/* VisualCS simulation — Reinforcement learning: a four-armed bandit comparing greedy, ε-greedy and UCB1; one Q-learning update by hand; Q-learning's greedy path on a ledge grid after 10, 50 and 500 episodes; SARSA's safer path; learning curves of both; and a sketch of deep Q-learning (slider: exploration rate ε), from VCS.pai */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('reinforcement-learning', function (kit) {
    const P = VCS.pai, plot = VCS.plot, G = P.GRID;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = plot.canvas(kit.stage, 1000, 440, 'Learning to act from rewards');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', BLUE = '#2563eb', PURPLE = '#7c3aed';
    let EPS = 0.1;
    const adj = p => p.path.filter(([r, c]) => P.isLedge(G, r + 1, c)).length;
    const smooth = (a, w) => a.map((_, i) => { const s = a.slice(Math.max(0, i - w + 1), i + 1); return s.reduce((x, y) => x + y, 0) / s.length; });
    function build() {
      const f = [], bands = [['greedy', P.bandit('greedy'), RED], ['ε-greedy 0.1', P.bandit('eps'), GREEN], ['UCB1', P.bandit('ucb'), BLUE]];
      f.push({ s: 0, kind: 'bandit', bands, t: `arms pay 1 with p = ${P.ARMS.join(', ')}; 200 runs × 1 000 pulls · late best-arm rate: ${bands.map(([n, r]) => `${n} ${(100 * r.pctOptimal.slice(-100).reduce((a, c) => a + c, 0) / 100).toFixed(0)}%`).join(', ')}`, x: 'Exploration.' });
      f.push({ s: 1, kind: 'update', t: 'Q-learning update: Q(s, a) = −3, r = −1, max Q(s′, ·) = −6, α = 0.5, γ = 1 → −3 + 0.5 × (−1 − 6 + 3) = −5', x: 'TD update.' });
      const ql = P.td('q', { seed: 2, eps: EPS, snap: [10, 50, 500] }), sa = P.td('sarsa', { seed: 2, eps: EPS, snap: [500] }), qs = P.qStar();
      [10, 50, 500].forEach(e => { const p = ql.snaps[e]; f.push({ s: 2, kind: 'grid', Q: ql.Q, path: p, path2: null, t: `Q-learning after ${e} episodes: greedy path ${p.done ? `reaches the goal, return ${p.ret}` : 'does not reach the goal yet'}${e === 500 ? ` (exact Q* = ${Math.max(...qs[G.start[0] * G.cols + G.start[1]])})` : ''}`, x: 'Q-learning.' }); });
      f.push({ s: 3, kind: 'grid', Q: sa.Q, path: sa.final, path2: ql.final, t: `SARSA after 500 episodes: return ${sa.final.ret}, with ${adj(sa.final)} step(s) beside the ledge (dashed = Q-learning’s ${ql.final.ret} route, ${adj(ql.final)} steps beside it)`, x: 'SARSA.' });
      f.push({ s: 4, kind: 'curves', a: smooth(ql.returns, 25), b: smooth(sa.returns, 25), t: `online return per episode (25-episode average), ε = ${EPS}: last 100 episodes Q-learning ${P.avg(ql.returns, 400, 500).toFixed(1)}, SARSA ${P.avg(sa.returns, 400, 500).toFixed(1)}; Q-learning’s exploration tips it off the ledge more often`, x: 'Learning curves.' });
      f.push({ s: 5, kind: 'deep', t: 'deep Q-learning: a network maps the state to Q-values for every action; transitions go into a replay buffer, and the target uses a slowly updated copy of the network', x: 'Deep RL.', end: true });
      return f;
    }
    const X0 = 30, Y0 = 70, C = 66;
    function drawGrid(ctx, th, fr) {
      for (let r = 0; r < G.rows; r++) for (let c = 0; c < G.cols; c++) { const x = X0 + c * C, y = Y0 + r * C, led = P.isLedge(G, r, c), st = r === G.start[0] && c === G.start[1], go = r === G.goal[0] && c === G.goal[1];
        ctx.fillStyle = led ? VCS.rgba(RED, 0.25) : st ? VCS.rgba(BLUE, 0.18) : go ? VCS.rgba(GREEN, 0.22) : th.surface; ctx.fillRect(x, y, C, C); ctx.strokeStyle = th.axis; ctx.lineWidth = 1; ctx.strokeRect(x, y, C, C);
        if (led) plot.label(ctx, '−50', x + C / 2, y + C / 2 + 5, { size: 12, weight: 800, align: 'center', color: RED });
        else if (fr.Q) { const v = Math.max(...fr.Q[r * G.cols + c]); if (!go) plot.label(ctx, v.toFixed(0), x + C - 6, y + 14, { size: 10, mono: true, align: 'right', color: th.muted }); }
        if (st) plot.label(ctx, 'S', x + 10, y + C - 8, { size: 13, weight: 800, color: BLUE }); if (go) plot.label(ctx, 'G', x + C / 2, y + C / 2 + 6, { size: 18, weight: 800, align: 'center', color: GREEN }); }
      const pts = p => p.path.map(([r, c]) => [X0 + c * C + C / 2, Y0 + r * C + C / 2]);
      if (fr.path2) plot.line(ctx, pts(fr.path2), th.muted, 3, [7, 5]);
      if (fr.path) { const q = pts(fr.path); plot.line(ctx, q, fr.path.done ? (fr.s === 3 ? PURPLE : GREEN) : AMBER, 4); ctx.beginPath(); ctx.arc(q[q.length - 1][0], q[q.length - 1][1], 7, 0, Math.PI * 2); ctx.fillStyle = fr.path.done ? GREEN : AMBER; ctx.fill(); }
      plot.label(ctx, 'step −1 · ledge −50 and back to S · small numbers = max Q', X0, Y0 + G.rows * C + 24, { size: 12, color: th.muted });
    }
    function chart(ctx, th, series, x0, y0, w, h, ymin, ymax, xmax, labels) {
      plot.line(ctx, [[x0, y0], [x0, y0 + h], [x0 + w, y0 + h]], th.axis, 1.5); const sy = v => y0 + h - h * (Math.max(ymin, Math.min(ymax, v)) - ymin) / (ymax - ymin);
      [ymin, (ymin + ymax) / 2, ymax].forEach(v => plot.label(ctx, String(+v.toFixed(2)), x0 - 6, sy(v) + 4, { size: 11, align: 'right', color: th.muted }));
      series.forEach(([pts, c, dash]) => plot.line(ctx, pts.map((v, i) => [x0 + w * i / (xmax - 1), sy(v)]), c, 2.5, dash || null));
      labels.forEach(([t, c], k) => plot.label(ctx, t, x0 + 10, y0 + 16 + k * 18, { size: 12, weight: 700, color: c }));
    }
    function render(i, fr) {
      cv.clear(); const ctx = cv.ctx, th = plot.theme();
      if (fr.kind === 'bandit') {
        chart(ctx, th, fr.bands.map(([, r, c]) => [smooth(r.pctOptimal, 20).filter((_, k) => k % 5 === 0), c]), 90, 50, 560, 300, 0, 1, 200, fr.bands.map(([n, r, c]) => [`${n}: mean reward ${r.meanReward.toFixed(3)}, regret ${r.regret.toFixed(0)}`, c]));
        plot.label(ctx, 'fraction of runs choosing the best arm (p = 0.7) at each pull', 370, 380, { size: 12, align: 'center', color: th.muted });
        P.ARMS.forEach((p, k) => { const x = 720 + k * 65, hgt = 240 * p; ctx.fillStyle = k === 3 ? GREEN : th.axis; ctx.fillRect(x, 340 - hgt, 44, hgt); plot.label(ctx, String(p), x + 22, 332 - hgt, { size: 12, weight: 800, align: 'center', color: th.text }); plot.label(ctx, `arm ${k + 1}`, x + 22, 360, { size: 12, align: 'center', color: th.muted }); });
        head.innerHTML = '<span class="ht-pill">BANDIT</span><span class="ht-pill r">greedy locks in</span><span class="ht-pill g">ε-greedy explores</span>';
      } else if (fr.kind === 'update') {
        drawGrid(ctx, th, { path: null });
        const x = X0 + 2 * C, y = Y0 + 2 * C; ctx.strokeStyle = AMBER; ctx.lineWidth = 4; ctx.strokeRect(x, y, C, C); ctx.strokeRect(x + C, y, C, C); plot.arrow(ctx, x + C / 2, y + C / 2, x + C * 1.5, y + C / 2, AMBER, { w: 3 });
        plot.label(ctx, 's', x + 8, y + 18, { size: 13, weight: 800, color: AMBER }); plot.label(ctx, 's′', x + C + 8, y + 18, { size: 13, weight: 800, color: AMBER });
        const lines = [['target = r + γ · max Q(s′, ·)', th.text], ['       = −1 + 1 × (−6) = −7', th.text], ['TD error δ = target − Q(s, a)', th.text], ['       = −7 − (−3) = −4', th.text], ['Q(s, a) ← −3 + 0.5 × (−4) = −5', GREEN], ['SARSA would use Q(s′, a′) of the', PURPLE], ['action it actually takes next', PURPLE]];
        lines.forEach(([t, c], k) => plot.label(ctx, t, 540, 100 + k * 34, { size: 15, mono: true, weight: k === 4 ? 800 : 400, color: c }));
        head.innerHTML = '<span class="ht-pill">TD UPDATE</span><span class="ht-pill b">α = 0.5, γ = 1</span>';
      } else if (fr.kind === 'grid') {
        drawGrid(ctx, th, fr);
        const px = 540; plot.label(ctx, fr.s === 3 ? 'SARSA (on-policy)' : 'Q-learning (off-policy)', px, 100, { size: 17, weight: 800, color: fr.s === 3 ? PURPLE : GREEN });
        plot.label(ctx, fr.s === 3 ? 'target r + γ Q(s′, a′), a′ from ε-greedy' : 'target r + γ max Q(s′, ·)', px, 130, { size: 14, mono: true, color: th.text });
        plot.label(ctx, `greedy return ${fr.path.ret}${fr.path.done ? '' : ' (not at goal)'}`, px, 170, { size: 15, weight: 700, color: fr.path.done ? GREEN : AMBER });
        plot.label(ctx, `path length ${fr.path.path.length - 1} steps`, px, 196, { size: 14, color: th.muted });
        if (fr.s === 3) plot.label(ctx, 'grey dashed = Q-learning route along the ledge', px, 226, { size: 13, color: th.muted });
        head.innerHTML = `<span class="ht-pill">${fr.s === 3 ? 'SARSA' : 'Q-LEARNING'}</span><span class="ht-pill b">ε = ${EPS}</span>${fr.path.done ? '<span class="ht-pill g">reaches goal</span>' : '<span class="ht-pill r">still learning</span>'}`;
      } else if (fr.kind === 'curves') {
        chart(ctx, th, [[fr.a, GREEN], [fr.b, PURPLE]], 90, 50, 840, 300, -100, 0, fr.a.length, [['Q-learning', GREEN], ['SARSA', PURPLE]]);
        plot.label(ctx, 'episode 1 → 500 · return per episode, 25-episode moving average', 510, 380, { size: 12, align: 'center', color: th.muted });
        head.innerHTML = '<span class="ht-pill">LEARNING CURVES</span><span class="ht-pill b">ε = ' + EPS + '</span>';
      } else {
        const box = (x, y, w, h, t, s, c) => { ctx.fillStyle = VCS.rgba(c, 0.12); ctx.fillRect(x, y, w, h); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h); plot.label(ctx, t, x + w / 2, y + h / 2 - 2, { size: 15, weight: 800, align: 'center', color: c }); plot.label(ctx, s, x + w / 2, y + h / 2 + 18, { size: 12, align: 'center', color: th.muted }); };
        box(40, 150, 160, 80, 'state s', 'pixels, sensors', BLUE); box(290, 130, 200, 120, 'Q-network', 'weights θ', GREEN); box(580, 150, 170, 80, 'Q(s, ·)', 'one value per action', GREEN); box(820, 150, 150, 80, 'action', 'ε-greedy argmax', AMBER);
        box(290, 310, 200, 80, 'replay buffer', '(s, a, r, s′) samples', PURPLE); box(580, 310, 170, 80, 'target network', 'copy θ⁻, updated slowly', RED);
        plot.arrow(ctx, 200, 190, 290, 190, th.text, { w: 2 }); plot.arrow(ctx, 490, 190, 580, 190, th.text, { w: 2 }); plot.arrow(ctx, 750, 190, 820, 190, th.text, { w: 2 });
        plot.line(ctx, [[895, 230], [895, 420], [430, 420]], PURPLE, 2, [6, 4]); plot.arrow(ctx, 430, 420, 430, 392, PURPLE, { w: 2 }); plot.label(ctx, 'store each transition', 760, 412, { size: 12, weight: 700, align: 'center', color: PURPLE }); plot.arrow(ctx, 390, 310, 390, 250, PURPLE, { w: 2, label: 'sample minibatch' }); plot.arrow(ctx, 665, 310, 520, 250, RED, { w: 2, dash: [6, 4], label: 'target r + γ max Q(s′; θ⁻)' });
        plot.label(ctx, 'policy methods (REINFORCE, PPO) learn π(a | s) directly; RLHF uses PPO-style updates against a learned reward model', 500, 70, { size: 13, align: 'center', color: th.muted });
        head.innerHTML = '<span class="ht-pill">DEEP RL</span><span class="ht-pill g">replay + target network</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'exploration ε', 0.05, 0.3, 0.05, EPS, v => { EPS = Math.round(v * 100) / 100; kit.setFrames(build(), true); }, v => (Math.round(v * 100) / 100).toFixed(2));
    return { frames: build(), render };
  });
})();
