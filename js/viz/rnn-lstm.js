/* VisualCS simulation — recurrent networks: an RNN unrolled over a review vs a bag of vectors, memory of the first word over 30 steps (RNN, GRU, LSTM), LSTM gates and cell state per word, GRU update/reset gates, attention weights and occlusion-based word influence (all computed by VCS.rnn) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('rnn-lstm', function (kit) {
    const R = VCS.rnn, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Recurrent network states, gates and attention over a sentence');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    let wh = 0.8; const W1 = R.tok(R.S1), W2 = R.tok(R.S2), X0 = 60, DX = 98;
    const cx = t => X0 + 40 + t * DX, f2 = v => v.toFixed(2);
    function words(ctx, ws, y, hl) { ws.forEach((w, t) => { ctx.save(); ctx.fillStyle = hl && hl(t) ? VCS.rgba(AMBER, 0.2) : VCS.rgba(GREY, 0.1); ctx.fillRect(cx(t) - 44, y - 16, 88, 24); ctx.restore(); plot.label(ctx, w, cx(t), y + 1, { size: 13, weight: 800, align: 'center' }); }); }
    /** Signed bars around a zero line for a series over the tokens. */
    function series(ctx, vals, y0, h, col, lab, fmt = f2, lo = -1, hi = 1) {
      const th = plot.theme(), Y = v => y0 + h - (v - lo) / (hi - lo) * h, z = Y(Math.max(lo, Math.min(hi, 0)));
      plot.line(ctx, [[X0, z], [X0 + 40 + (vals.length - 1) * DX + 44, z]], th.axis, 1); plot.label(ctx, lab, 8, y0 + h / 2 + 4, { size: 12, weight: 800, color: col });
      vals.forEach((v, t) => { const y = Y(v); ctx.save(); ctx.fillStyle = VCS.rgba(typeof col === 'function' ? col(v) : col, 0.7); ctx.fillRect(cx(t) - 18, Math.min(y, z), 36, Math.max(1.5, Math.abs(y - z))); ctx.restore(); plot.label(ctx, fmt(v), cx(t), (v >= 0 ? Math.min(y, z) - 4 : Math.max(y, z) + 13), { size: 11, weight: 800, align: 'center', mono: true }); });
    }
    const pn = v => (v >= 0 ? GREEN : RED);
    function build() {
      return [
        { s: 0, ph: 'unroll', t: 'An RNN reads in order; a bag of vectors does not', x: 'The hidden state (bars) turns positive at “generous”, decays through neutral words and flips negative at “bad”. Reversing the sentence reverses the verdict — but the average word vector is −0.02 both times.' },
        { s: 1, ph: 'mem', t: 'How long is the first word remembered?', x: 'Sensitivity of the state to the first word’s vector, after 1 … 30 neutral words (log scale). A plain RNN multiplies by w_h(1 − h²) < 1 every step and forgets exponentially; the LSTM’s cell path multiplies by the forget gate ≈ 0.99 and keeps it.' },
        { s: 2, ph: 'lstm', t: 'Inside the LSTM: gates and cell state per word', x: 'Forget gate f stays near 1 except at “but” (0.27), wiping most of the earlier praise; input gate i opens for strong words; the cell c accumulates, and h = o·tanh(c) is what the next layer sees.' },
        { s: 3, ph: 'gru', t: 'Inside the GRU: update and reset gates', x: 'Update gate z (how much the new candidate replaces the old state) is high for “generous”, “but” and “bad”; reset gate r (how much of the past is used in the candidate) drops to 0.12 at “but”. With z = 0.88 at “bad”, the negative candidate dominates.' },
        { s: 4, ph: 'attn', t: 'Attention over the hidden states', x: 'Each state gets a score; softmax turns scores into weights that sum to 1. The classifier uses the weighted context instead of only the last state, and the weights show where it looked.' },
        { s: 5, ph: 'occ', t: 'Which words decided it? Occlusion', x: 'Skip each word in turn and re-run the model: the change in P(positive) is that word’s influence. Removing “bad” raises P(positive) from 0.04 to 0.70; the neutral words change nothing.', end: true }
      ];
    }
    function draw(i, fr, t) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), g1 = R.gru(W1);
      head.innerHTML = `<span class="ht-pill">bag of vectors ${R.bag(W1).toFixed(3)} (both orders)</span><span class="ht-pill r">GRU final h ${f2(g1[g1.length - 1].h)}</span><span class="ht-pill g">reversed ${f2(R.gru(W2).slice(-1)[0].h)}</span><span class="ht-pill b">w_h = ${wh}</span>`;
      if (fr.ph === 'unroll') {
        const n = Math.max(1, Math.ceil(t * W1.length)), a = R.rnn(W1, 1.5, wh).slice(0, n), b = R.rnn(W2, 1.5, wh).slice(0, n);
        words(ctx, W1, 30); series(ctx, a.map(s => s.h), 50, 120, pn, 'RNN h');
        for (let k = 1; k < n; k++) plot.arrow(ctx, cx(k - 1) + 22, 44, cx(k) - 22, 44, GREY, { w: 1.2 });
        words(ctx, W2, 220); series(ctx, b.map(s => s.h), 240, 120, pn, 'RNN h');
        calc.textContent = `sentence 1 ends at ${f2(R.rnn(W1, 1.5, wh).slice(-1)[0].h)} (negative) · reversed ends at ${f2(R.rnn(W2, 1.5, wh).slice(-1)[0].h)} (positive) · bag of vectors −0.022 for both`;
        return;
      }
      if (fr.ph === 'mem') {
        const x0 = 90, y0 = 30, w = 820, h = 300, X = k => x0 + k / 30 * w, Y = v => y0 + h - (Math.log10(Math.max(v, 1e-9)) + 8) / 8 * h;
        plot.line(ctx, [[x0, y0 + h], [x0 + w, y0 + h]], th.axis, 1); plot.line(ctx, [[x0, y0], [x0, y0 + h]], th.axis, 1);
        [-8, -6, -4, -2, 0].forEach(p => plot.label(ctx, `1e${p}`, x0 - 6, Y(Math.pow(10, p)) + 4, { size: 10, align: 'right', color: th.muted })); [0, 10, 20, 30].forEach(k => plot.label(ctx, String(k), X(k), y0 + h + 15, { size: 10, align: 'center', color: th.muted }));
        plot.label(ctx, 'neutral words after the first word', x0 + w, y0 + h + 30, { size: 11, weight: 800, align: 'right' });
        const rn = (() => { const ws = ['bad', ...Array(30).fill('the')], up = R.rnn(ws, 1.5, wh, { 0: -1 + 1e-4 }), dn = R.rnn(ws, 1.5, wh, { 0: -1 - 1e-4 }); return up.map((x, k) => Math.abs((x.h - dn[k].h) / 2e-4)); })();
        [['RNN', rn, RED], ['GRU', R.memory('gru'), AMBER], ['LSTM', R.memory('lstm'), GREEN]].forEach(([nm, v, col], q) => { plot.line(ctx, v.map((y, k) => [X(k), Y(y)]), col, 2.6); plot.label(ctx, `${nm}: ${v[30].toExponential(1)}`, X(30) - 4, Y(v[30]) + (q === 1 ? 18 : -8), { size: 12, weight: 800, align: 'right', color: col, bg: th.surface }); });
        calc.textContent = `|∂h/∂s₁| after 30 steps — RNN ${rn[30].toExponential(1)}, GRU ${R.memory('gru')[30].toExponential(1)}, LSTM ${R.memory('lstm')[30].toExponential(1)}`;
        return;
      }
      if (fr.ph === 'lstm') {
        const l = R.lstm(W1); words(ctx, W1, 24, k => ['generous', 'but', 'bad'].includes(W1[k]));
        series(ctx, l.map(s => s.f), 44, 60, BLUE, 'forget f', f2, 0, 1); series(ctx, l.map(s => s.i), 120, 60, PURPLE, 'input i', f2, 0, 1); series(ctx, l.map(s => s.c), 200, 90, pn, 'cell c'); series(ctx, l.map(s => s.h), 305, 80, pn, 'h');
        calc.textContent = 'c = f·c₋₁ + i·g, g = tanh(2·sentiment), o = σ(2) = 0.88, h = o·tanh(c)';
        return;
      }
      if (fr.ph === 'gru') {
        words(ctx, W1, 24, k => ['generous', 'but', 'bad'].includes(W1[k]));
        series(ctx, g1.map(s => s.z), 44, 70, AMBER, 'update z', f2, 0, 1); series(ctx, g1.map(s => s.r), 130, 70, PURPLE, 'reset r', f2, 0, 1); series(ctx, g1.map(s => s.ht), 215, 75, pn, 'candidate h̃'); series(ctx, g1.map(s => s.h), 305, 80, pn, 'h');
        const b = g1[W1.indexOf('bad')]; calc.textContent = `at “bad”: z = ${f2(b.z)}, r = ${f2(b.r)}, h̃ = ${f2(b.ht)} → h = (1 − z)·${f2(g1[W1.length - 2].h)} + z·${f2(b.ht)} = ${f2(b.h)}`;
        return;
      }
      if (fr.ph === 'attn') {
        const a = R.attention(W1); words(ctx, W1, 24);
        series(ctx, a.st.map(s => s.h), 44, 110, pn, 'state h');
        series(ctx, a.a, 190, 120, PURPLE, 'weight α', f2, 0, 0.5);
        a.a.forEach((v, k) => plot.line(ctx, [[cx(k), 320], [520, 372]], VCS.rgba(PURPLE, Math.min(1, v * 2)), 1 + 6 * v));
        ctx.save(); ctx.fillStyle = th.surface; ctx.strokeStyle = PURPLE; ctx.lineWidth = 2.5; ctx.fillRect(440, 362, 160, 30); ctx.strokeRect(440, 362, 160, 30); ctx.restore();
        plot.label(ctx, `context ${f2(a.ctx)}`, 520, 382, { size: 13, weight: 800, align: 'center', color: PURPLE });
        calc.textContent = `scores eₜ = 4|hₜ| → softmax weights; largest: ${a.a.map((v, k) => [v, W1[k]]).sort((x, y) => y[0] - x[0]).slice(0, 2).map(([v, w]) => `${w} ${f2(v)}`).join(', ')}`;
        return;
      }
      const oc = R.occlusion(W1); words(ctx, W1, 40, k => Math.abs(oc[k].d) > 0.05);
      series(ctx, oc.map(o => -o.d), 70, 240, v => (v >= 0 ? RED : GREEN), 'influence', v => (Math.abs(v) < 0.005 ? '0' : f2(v)), -1, 1);
      plot.label(ctx, 'bar = P(positive) without the word − P(positive) with it', X0, 370, { size: 12, weight: 700, color: th.muted });
      const w3 = R.tok(R.S3), o3 = R.occlusion(w3); plot.label(ctx, `“${R.S3}”: ${o3.filter(o => Math.abs(o.d) > 0.02).map(o => `${o.w} ${f2(-o.d)}`).join(', ')}`, X0, 392, { size: 12, weight: 800, color: RED });
      calc.textContent = `P(positive) = ${f2(R.pPos(g1[g1.length - 1].h))}; removing “bad” → ${f2(R.pPos(R.gru(W1, {}, W1.length - 1).slice(-1)[0].h))}`;
    }
    function render(i, fr, o) { plot.animate(C, o && o.animate && fr.ph === 'unroll', 2600, tt => draw(i, fr, tt)); }
    kit.slider(ctrl, 'RNN recurrent weight w_h', 0.2, 1.2, 0.1, wh, v => { wh = Math.round(v * 10) / 10; kit.rerender(); }, v => v.toFixed(1));
    return { frames: build(), render };
  });
})();
