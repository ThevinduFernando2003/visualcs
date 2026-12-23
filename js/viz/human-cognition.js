/* VisualCS simulation — human cognition: a Model Human Processor reaction timeline, chunking a code against the 7 ± 2 working-memory span, decay of an unrehearsed memory, Hick–Hyman decision time for flat versus grouped menus, the power law of practice, and slips versus mistakes (all computed by VCS.human) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('human-cognition', function (kit) {
    const H = VCS.human, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'The human information processor');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    const DIGITS = '40719382651739';
    let len = 10, n = 15;
    const sizesFor = L => { const s = []; let r = L; while (r > 4) { s.push(3); r -= 3; } if (r) s.push(r); return s; };
    function build() {
      const code = DIGITS.slice(0, len), ch = H.chunk(code, sizesFor(len)), g = Math.max(2, Math.round(Math.sqrt(n)));
      return [
        { s: 1, ph: 'mhp', t: `Simple reaction ≈ ${H.simpleRT()} ms`, x: 'A light comes on and the user presses a key. One perceptual cycle (≈100 ms), one cognitive cycle (≈70 ms) and one motor cycle (≈70 ms) add up to about 240 ms. The fast and slow ranges give 105–470 ms.' },
        { s: 2, ph: 'chunk', t: `A ${len}-digit code: ${len} items vs ${ch.length} chunks`, x: `Short-term memory holds about 7 ± 2 chunks. ${len} separate digits are ${H.fitsSTM(len).risk}; grouped as ${ch.join(' ')} they are ${ch.length} chunks — ${H.fitsSTM(ch.length).risk}.` },
        { s: 3, ph: 'decay', t: 'Unrehearsed memories fade; rehearsal and spacing make them last', x: 'Without rehearsal, an item drops out of short-term memory within seconds (strength S small). Each spaced review increases S, so the forgetting curve flattens.' },
        { s: 4, ph: 'hick', t: `Hick–Hyman: ${n} items flat = ${H.hick(n).toFixed(0)} ms; ${g} groups = ${(H.hick(g) + H.hick(Math.ceil(n / g))).toFixed(0)} ms`, x: 'Choice time grows with log₂(n + 1), so doubling the options adds only one bit (150 ms). Splitting into groups adds a whole extra decision, so for familiar items a broad, flat menu is usually faster.' },
        { s: 5, ph: 'practice', t: `Power law of practice: 20 s → ${H.practice(20, 10).toFixed(1)} s by trial 10`, x: 'T_n = T₁·n^(−α). Early practice brings big gains, later practice small ones. On a log–log plot the curve is a straight line with slope −α.' },
        { s: 6, ph: 'errors', t: 'Slips vs mistakes', x: 'A slip is the right intention carried out wrongly; fix it with better interface design (spacing, undo, forcing functions). A mistake is the wrong intention from a wrong mental model; fix it with better understanding (feedback, explanation).', end: true }
      ];
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill">RT ≈ ${H.simpleRT()} ms</span><span class="ht-pill b">code ${len} digits → ${H.chunk(DIGITS.slice(0, len), sizesFor(len)).length} chunks</span><span class="ht-pill g">Hick(${n}) = ${H.hick(n).toFixed(0)} ms</span>`;
      if (fr.ph === 'mhp') {
        const S = 2.2, x0 = 80; let x = x0; const parts = [['perceptual', BLUE], ['cognitive', PURPLE], ['motor', GREEN]];
        parts.forEach(([p, c0]) => { const [t, lo, hi] = H.MHP[p], w = t * S; ctx.save(); ctx.fillStyle = VCS.rgba(c0, 0.8); ctx.fillRect(x, 120, w, 60); ctx.restore(); plot.label(ctx, `${p} τ = ${t} ms`, x + w / 2, 155, { size: 13, weight: 800, align: 'center', color: '#fff' }); plot.label(ctx, `${lo}–${hi}`, x + w / 2, 200, { size: 11, align: 'center', color: th.muted }); x += w; });
        plot.label(ctx, '💡 light on', x0 - 10, 100, { size: 13, weight: 800 }); plot.label(ctx, `⌨ key pressed at ${H.simpleRT()} ms`, x, 100, { size: 13, weight: 800, align: 'right' }); plot.line(ctx, [[x0, 230], [x0 + 500 * S * 0.5, 230]], th.axis, 1);
        H.STIMULUS.forEach(([s, t], q) => { ctx.save(); ctx.fillStyle = VCS.rgba(AMBER, 0.75); ctx.fillRect(x0, 270 + q * 34, t * 0.8, 24); ctx.restore(); plot.label(ctx, `${s} ≈ ${t} ms`, x0 + t * 0.8 + 8, 287 + q * 34, { size: 12.5 }); });
        plot.label(ctx, 'reaction time by stimulus (Dix)', x0, 260, { size: 12, color: th.muted });
        calc.textContent = `simple RT = ${H.MHP.perceptual[0]} + ${H.MHP.cognitive[0]} + ${H.MHP.motor[0]} = ${H.simpleRT()} ms (fast ${H.simpleRT(1)}, slow ${H.simpleRT(2)})`; return;
      }
      if (fr.ph === 'chunk') {
        const code = DIGITS.slice(0, len), ch = H.chunk(code, sizesFor(len));
        plot.label(ctx, 'as digits', 40, 70, { size: 13, weight: 800, color: RED }); [...code].forEach((d, k) => { const x = 140 + k * 52; ctx.save(); ctx.strokeStyle = k < 7 ? BLUE : k < 9 ? AMBER : RED; ctx.lineWidth = 2; ctx.strokeRect(x, 45, 44, 44); ctx.restore(); plot.label(ctx, d, x + 22, 75, { size: 20, weight: 800, mono: true, align: 'center' }); });
        plot.label(ctx, 'as chunks', 40, 190, { size: 13, weight: 800, color: GREEN }); let x = 140; ch.forEach(c => { const w = c.length * 30 + 16; ctx.save(); ctx.fillStyle = VCS.rgba(GREEN, 0.15); ctx.strokeStyle = GREEN; ctx.lineWidth = 2; ctx.fillRect(x, 165, w, 44); ctx.strokeRect(x, 165, w, 44); ctx.restore(); plot.label(ctx, c, x + w / 2, 195, { size: 20, weight: 800, mono: true, align: 'center' }); x += w + 18; });
        [[len, 'digits', 290], [ch.length, 'chunks', 340]].forEach(([k, lab, y]) => { ctx.save(); ctx.fillStyle = VCS.rgba(GREY, 0.15); ctx.fillRect(140, y, 9 * 60, 26); ctx.fillStyle = k <= 5 ? GREEN : k <= 9 ? AMBER : RED; ctx.fillRect(140, y, Math.min(k, 9) * 60, 26); ctx.restore(); plot.label(ctx, `${k} ${lab} — ${H.fitsSTM(k).risk}`, 140 + 9 * 60 + 12, y + 18, { size: 13, weight: 800 }); });
        plot.line(ctx, [[140 + 5 * 60, 280], [140 + 5 * 60, 375]], th.muted, 1, [4, 3]); plot.line(ctx, [[140 + 9 * 60, 280], [140 + 9 * 60, 375]], th.muted, 1, [4, 3]); plot.label(ctx, '7 ± 2', 140 + 7 * 60, 276, { size: 12, align: 'center', color: th.muted });
        calc.textContent = `${code} → ${ch.join(' ')}`; return;
      }
      if (fr.ph === 'decay') {
        const X0 = 80, Y0 = 350, Xs = t => X0 + t * 26, Ys = r => Y0 - r * 290; plot.line(ctx, [[X0, Y0], [X0 + 820, Y0]], th.axis, 1); plot.line(ctx, [[X0, Y0], [X0, 50]], th.axis, 1);
        [[2, RED, 'no rehearsal (S = 2 s)'], [8, AMBER, 'rehearsed once (S = 8 s)'], [30, GREEN, 'spaced reviews (S = 30 s)']].forEach(([S, c0, lab], q) => { const pts = []; for (let t = 0; t <= 30; t += 0.25) pts.push([Xs(t), Ys(H.retention(t, S))]); plot.line(ctx, pts, c0, 3); plot.label(ctx, `${lab}: ${(H.retention(10, S) * 100).toFixed(0)}% at 10 s`, Xs(30) - 4, 70 + q * 24, { size: 12, weight: 800, align: 'right', color: c0 }); });
        [0, 10, 20, 30].forEach(t => plot.label(ctx, `${t} s`, Xs(t), Y0 + 16, { size: 11, align: 'center', color: th.muted })); plot.label(ctx, 'retention', X0 - 6, 46, { size: 12, align: 'right', color: th.muted });
        calc.textContent = 'R = e^(−t/S): ' + [2, 8, 30].map(S => `S = ${S}: R(10 s) = ${H.retention(10, S).toFixed(3)}`).join(' · '); return;
      }
      if (fr.ph === 'hick') {
        const X0 = 80, Y0 = 350, Xs = k => X0 + k * 13, Ys = t => Y0 - (t - 200) * 0.24, g = Math.max(2, Math.round(Math.sqrt(n)));
        plot.line(ctx, [[X0, Y0], [X0 + 800, Y0]], th.axis, 1); plot.line(ctx, [[X0, Y0], [X0, 40]], th.axis, 1);
        const flat = [], grp = []; for (let k = 1; k <= 60; k++) { flat.push([Xs(k), Ys(H.hick(k))]); const gg = Math.max(2, Math.round(Math.sqrt(k))); grp.push([Xs(k), Ys(H.hick(gg) + H.hick(Math.ceil(k / gg)))]); }
        plot.line(ctx, flat, BLUE, 3); plot.line(ctx, grp, AMBER, 3, [6, 4]); plot.point(ctx, Xs(n), Ys(H.hick(n)), 'circle', BLUE, 7); plot.point(ctx, Xs(n), Ys(H.hick(g) + H.hick(Math.ceil(n / g))), 'circle', AMBER, 7);
        plot.label(ctx, 'flat menu: a + b·log₂(n + 1)', Xs(60) - 4, Ys(H.hick(60)) + 20, { size: 12.5, weight: 800, align: 'right', color: BLUE }); plot.label(ctx, 'grouped (√n groups): two decisions', Xs(60) - 4, Ys(H.hick(8) + H.hick(8)) - 10, { size: 12.5, weight: 800, align: 'right', color: AMBER });
        [10, 20, 30, 40, 50, 60].forEach(k => plot.label(ctx, String(k), Xs(k), Y0 + 16, { size: 11, align: 'center', color: th.muted })); [400, 700, 1000, 1300].forEach(t => plot.label(ctx, `${t}`, X0 - 6, Ys(t) + 4, { size: 11, align: 'right', color: th.muted }));
        plot.label(ctx, 'number of items n', Xs(30), Y0 + 34, { size: 12, align: 'center', color: th.muted }); plot.label(ctx, 'ms', X0 - 6, 36, { size: 12, align: 'right', color: th.muted });
        calc.textContent = `n = ${n}: flat ${H.hick(n).toFixed(0)} ms · ${g} groups of ≤ ${Math.ceil(n / g)}: ${H.hick(g).toFixed(0)} + ${H.hick(Math.ceil(n / g)).toFixed(0)} = ${(H.hick(g) + H.hick(Math.ceil(n / g))).toFixed(0)} ms`; return;
      }
      if (fr.ph === 'practice') {
        const X0 = 80, Y0 = 350, Xs = k => X0 + (k - 1) * 20, Ys = t => Y0 - t * 14; plot.line(ctx, [[X0, Y0], [X0 + 800, Y0]], th.axis, 1); plot.line(ctx, [[X0, Y0], [X0, 50]], th.axis, 1);
        const pts = []; for (let k = 1; k <= 40; k++) pts.push([Xs(k), Ys(H.practice(20, k))]); plot.line(ctx, pts, PURPLE, 3); for (let k = 1; k <= 40; k++) plot.point(ctx, Xs(k), Ys(H.practice(20, k)), 'circle', PURPLE, 3);
        [1, 10, 20, 40].forEach(k => plot.label(ctx, `${H.practice(20, k).toFixed(1)} s`, Xs(k) + 6, Ys(H.practice(20, k)) - 8, { size: 12, weight: 800, color: PURPLE }));
        [1, 10, 20, 30, 40].forEach(k => plot.label(ctx, String(k), Xs(k), Y0 + 16, { size: 11, align: 'center', color: th.muted })); plot.label(ctx, 'trial', Xs(20), Y0 + 34, { size: 12, align: 'center', color: th.muted });
        calc.textContent = `T_n = 20 · n^(−0.4): trial 10 → ${H.practice(20, 10).toFixed(2)} s; reaching 6 s takes ${H.trialsTo(20, 6)} trials`; return;
      }
      H.ERRORS.forEach(([e, k, why], q) => { const y = 40 + q * 70, c0 = k === 'slip' ? AMBER : RED; ctx.save(); ctx.fillStyle = VCS.rgba(c0, 0.12); ctx.fillRect(30, y, 940, 60); ctx.restore(); plot.label(ctx, k.toUpperCase(), 50, y + 36, { size: 15, weight: 800, color: c0 }); plot.label(ctx, e, 160, y + 24, { size: 13.5, weight: 800 }); plot.label(ctx, why, 160, y + 46, { size: 12, color: th.muted }); });
      calc.textContent = 'slip → interface design (spacing, undo, forcing functions) · mistake → better understanding (feedback, explanation)';
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'code length', 5, 14, 1, len, v => { len = v; kit.setFrames(build(), true); }, v => `${v} digits`);
    kit.slider(ctrl, 'menu items', 2, 60, 1, n, v => { n = v; kit.setFrames(build(), true); }, v => String(v));
    return { frames: build(), render };
  });
})();
