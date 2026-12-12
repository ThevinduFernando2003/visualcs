/* VisualCS simulation — timing diagrams: D latch vs D flip-flop (editable D) and a 3-bit counter / clock divider */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('sequential-logic', function (kit) {
    const S = VCS.seq, P = VCS.plot, T = 32;
    const cap = kit.h('div', { class: 'sim-cap' }); kit.stage.appendChild(cap);
    const C = P.canvas(kit.stage, 1000, 330, 'Timing diagram');
    const info = kit.h('div', {}); kit.stage.appendChild(info);
    let mode = 'ff', D = S.defaultD.slice();
    const clk = S.clockWave(T), X0 = 110, W = 870, dx = W / T, RH = 56, Y0 = 18;
    const rows = () => mode === 'ff' ? [['CLK', clk], ['D', D], ['Q latch', S.dLatch(D, clk)], ['Q flip-flop', S.dFlipFlop(D, clk)]]
      : (() => { const c = S.counter(clk, 3); return [['CLK', clk], ['Q0 (÷2)', c.Q[0]], ['Q1 (÷4)', c.Q[1]], ['Q2 (÷8)', c.Q[2]], c.count]; })();
    function build() {
      const fr = [];
      if (mode === 'ff') {
        const L = S.dLatch(D, clk), F = S.dFlipFlop(D, clk);
        for (let t = 0; t <= T; t += 2) {
          const r = t > 0 && t < T && S.rising(clk, t), hi = t < T && clk[t];
          let x;
          if (t === 0) x = 'The clock (period 4 units) starts low. Both outputs start at 0.';
          else if (t === T) x = 'Compare the two Q rows: the flip-flop changed only at ↑ edges; the latch also copied every change of D that happened while CLK was high.';
          else if (r) x = `↑ Rising edge at t = ${t}: the flip-flop samples D = <b>${D[t - 1]}</b> and Q becomes ${F[t]}. The latch opens and also shows D.`;
          else x = `↓ Falling edge at t = ${t}: the latch closes and <b>holds ${L[t]}</b>; the flip-flop keeps ${F[t]}. ${D.slice(t - 2, t).some((v, k) => v !== D[t - 2]) ? 'D changed during the high phase — the latch followed, the flip-flop did not.' : ''}`;
          fr.push({ s: t === 0 ? 0 : r ? 2 : 1, t: t === 0 ? 'Clock starts' : t === T ? 'Latch vs flip-flop' : `t = ${t}: ${r ? 'rising' : 'falling'} edge`, x, cur: Math.min(t, T) });
        }
      } else {
        const c = S.counter(clk, 3);
        fr.push({ s: 3, t: '3-bit counter = register + adder', x: 'Three D flip-flops hold the count; an adder feeds Q + 1 back to D. Every ↑ edge the count advances.', cur: 0 });
        for (let t = 2; t < T; t += 4) fr.push({ s: t >= 18 ? 4 : 3, t: `↑ edge at t = ${t}: count = ${c.count[t]} (${c.count[t].toString(2).padStart(3, '0')})`, x: `${t === 2 ? 'Q0 toggles on every edge.' : ''} Q0 has half the clock frequency, Q1 a quarter, Q2 an eighth — a counter is a <b>clock divider</b>.${c.count[t] === 0 ? ' 111 + 1 wrapped round to 000 (mod 8).' : ''}`, cur: t + 1 });
        fr.push({ s: 5, t: 'A counter is a state machine', x: 'States 0 → 1 → … → 7 → 0 with no inputs (a Moore FSM whose outputs are the state bits). Add inputs (enable, reset, up/down) and the same structure becomes any controller.', cur: T });
      }
      return fr;
    }
    function draw(i, f) {
      const th = P.theme(), ctx = C.ctx; C.clear();
      const R = rows(), n = mode === 'ff' ? 4 : 4, cnt = mode === 'ct' ? R[4] : null;
      ctx.font = '600 13px system-ui, sans-serif'; ctx.textBaseline = 'middle';
      for (let t = 0; t < T; t++) if (S.rising(clk, t)) { ctx.strokeStyle = th.grid; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(X0 + t * dx, Y0); ctx.lineTo(X0 + t * dx, Y0 + n * RH + 8); ctx.stroke(); ctx.setLineDash([]); }
      for (let r = 0; r < n; r++) {
        const [name, w] = R[r], y = Y0 + r * RH, hi = y + 8, lo = y + RH - 16;
        ctx.fillStyle = th.text; ctx.textAlign = 'right'; ctx.fillText(name, X0 - 12, (hi + lo) / 2);
        const col = r === 0 ? th.muted : mode === 'ff' ? [th.muted, '#d97706', '#2563eb', '#16a34a'][r] : ['#7c3aed', '#2563eb', '#0891b2', '#16a34a'][r];
        ctx.strokeStyle = col; ctx.lineWidth = 2.4; ctx.beginPath();
        const end = Math.min(f.cur, T);
        for (let t = 0; t < end; t++) {
          const yv = w[t] ? hi : lo, x = X0 + t * dx;
          if (t === 0) ctx.moveTo(x, yv); else if (w[t] !== w[t - 1]) ctx.lineTo(x, yv); else ctx.lineTo(x, yv);
          ctx.lineTo(x + dx, yv);
        }
        ctx.stroke();
        if (end < T) { ctx.fillStyle = VCS.rgba(th.faint, 0.12); ctx.fillRect(X0 + end * dx, hi - 4, (T - end) * dx, lo - hi + 8); }
      }
      if (cnt) { ctx.textAlign = 'center'; ctx.fillStyle = th.muted; for (let t = 2; t < Math.min(f.cur, T); t += 4) ctx.fillText(cnt[t], X0 + (t + 2) * dx, Y0 + n * RH + 6); }
      // cursor
      const cx = X0 + Math.min(f.cur, T) * dx;
      ctx.strokeStyle = th.tp; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx, 4); ctx.lineTo(cx, Y0 + n * RH + 14); ctx.stroke();
      ctx.textAlign = 'left'; ctx.fillStyle = th.faint; ctx.font = '12px system-ui, sans-serif'; ctx.fillText('t →', X0 + W - 20, Y0 + n * RH + 22);
      cap.textContent = mode === 'ff' ? 'Timing diagram · click the D row to toggle D in that time slot' : '3-bit synchronous counter · numbers = count after each ↑ edge';
      const k = Math.min(f.cur, T - 1);
      info.innerHTML = mode === 'ff' ? `<div class="calc">t = ${f.cur}   CLK = ${clk[k]}   D = ${D[k]}   Q(latch) = ${R[2][1][k]}   Q(flip-flop) = ${R[3][1][k]}</div>` : `<div class="calc">count = ${cnt[k]} = ${cnt[k].toString(2).padStart(3, '0')}  (Q2 Q1 Q0)</div>`;
    }
    C.cv.addEventListener('click', e => {
      if (mode !== 'ff') return;
      const [mx, my] = C.pos(e); const t = Math.floor((mx - X0) / dx);
      if (my < Y0 + RH || my > Y0 + 2 * RH || t < 0 || t >= T) return;
      D[t] ^= 1; kit.setFrames(build(), true);
    });
    kit.caption('Mode');
    const mb = {};
    [['ff', '🪞 Latch vs flip-flop'], ['ct', '🔢 3-bit counter']].forEach(([id, l]) => { mb[id] = kit.button(l, () => { mode = id; Object.values(mb).forEach(b => b.classList.toggle('on', b === mb[id])); kit.setFrames(build(), false); }); });
    mb.ff.classList.add('on');
    kit.button('↺ Reset D', () => { D = S.defaultD.slice(); kit.setFrames(build(), true); });
    kit.button('⚡ Glitch while high', () => { D = Array(T).fill(0); [9, 10, 17, 25, 26].forEach(t => D[t] = 1); kit.setFrames(build(), true); });
    return { frames: build(), render: draw };
  });
})();
