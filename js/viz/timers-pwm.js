/* VisualCS simulation — prescaled ticks, overflow and CTC compare match, ISR pre-emption vs polling latency, fast PWM, and timer design for a target frequency */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('timers-pwm', function (kit) {
    const T = VCS.tmr, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 360, 'Timer counter value over time with events, interrupts and output pin');
    const side = kit.h('div', { class: 'gt-side', style: 'overflow-x:auto' }); kit.stage.appendChild(side);
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ed = kit.h('div', { class: 'lp-panel' }); kit.below.appendChild(ed);
    const ctrl = kit.h('div', { class: 'sliders' }); kit.below.appendChild(ctrl);
    const S = { N: 64, bits: 8, ocr: 124, duty: 191, isrUs: 200, poll: 10, target: 500 };
    const r3 = v => String(Math.round(v * 1000) / 1000);
    const tm = s => (s >= 1 ? r3(s) + ' s' : s >= 1e-3 ? r3(s * 1e3) + ' ms' : r3(s * 1e6) + ' µs');
    const hz = f => (f >= 1e6 ? r3(f / 1e6) + ' MHz' : f >= 1e3 ? r3(f / 1e3) + ' kHz' : r3(f) + ' Hz');
    const max = () => Math.pow(2, S.bits) - 1;
    function build() {
      S.ocr = Math.min(S.ocr, max());
      const D = T.design(S.target, S.bits), P = T.pwm(S.N, S.duty);
      return [
        { s: 0, ph: 'pre', t: `Prescaler ÷${S.N}: one timer tick every ${S.N} clock cycles = ${tm(T.tick(S.N))}`, x: `The 16 MHz system clock ticks every 62.5 ns. The prescaler passes on one pulse per ${S.N} cycles, so the counter TCNT advances at ${hz(T.FCLK / S.N)}. A bigger prescaler gives a longer range but coarser resolution.` },
        { s: 1, ph: 'normal', t: `Normal mode: ${S.bits}-bit counter overflows every ${tm(T.overflow(S.N, S.bits))}`, x: `TCNT climbs from 0 to ${max()} and wraps to 0. Each wrap sets the overflow flag TOV; with the overflow interrupt enabled, the ISR runs ${hz(1 / T.overflow(S.N, S.bits))} times a second.` },
        { s: 2, ph: 'ctc', t: `CTC: reset at OCR = ${S.ocr} → interrupt every ${tm(T.ctc(S.N, S.ocr))} (${hz(1 / T.ctc(S.N, S.ocr))})`, x: `In Clear-Timer-on-Compare mode the counter resets when TCNT = OCR, so the period is (OCR + 1) × N / f_clk. Toggling a pin on each match makes a square wave of half that frequency (${hz(1 / T.ctc(S.N, S.ocr) / 2)}).` },
        { s: 3, ph: 'isr', t: `ISR pre-empts the main loop: CPU load ${r3(S.isrUs * 1e-6 / T.ctc(S.N, S.ocr) * 100)}%`, x: `Every compare match the CPU stops the main loop, saves context and runs the ${S.isrUs} µs ISR. Below: random events handled by polling every ${S.poll} ms wait up to ${S.poll} ms; an interrupt reacts in about a microsecond.` },
        { s: 4, ph: 'pwm', t: `Fast PWM: ${hz(P.freq)}, duty ${r3(P.duty * 100)}% → average ${r3(P.vavg)} V`, x: `The pin is set when TCNT restarts at 0 and cleared when TCNT passes OCR = ${S.duty}. Duty = (OCR + 1)/256. The LED or motor responds to the average — so the brightness follows the duty cycle.` },
        { s: 5, ph: 'design', t: D.best ? `Target ${hz(S.target)} → N = ${D.best.N}, OCR = ${D.best.top} (${D.best.err === 0 ? 'exact' : 'error ' + r3(D.best.err) + '%'})` : `Target ${hz(S.target)} is out of range for a ${S.bits}-bit timer`, x: `For each prescaler, OCR = 16 MHz / (N × f) − 1, rounded. It must fit in ${S.bits} bits (≤ ${max()}). Among those that fit, the smallest error wins, then the smallest prescaler for the finest resolution.`, end: true }
      ];
    }
    function axesT(ctx, box, span, ymax, ylabel) { return plot.axes(ctx, box, [0, span], [0, ymax], { xlabel: 'time', ylabel, xticks: 5, yticks: 4, xfmt: v => tm(v), yfmt: v => String(Math.round(v)) }); }
    function saw(ctx, A, period, top, span, color) { ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.beginPath(); for (let t0 = 0; t0 < span; t0 += period) { ctx.moveTo(A.X(t0), A.Y(0)); const t1 = Math.min(span, t0 + period); ctx.lineTo(A.X(t1), A.Y(top * (t1 - t0) / period)); } ctx.stroke(); }
    function digital(ctx, X, y, h, edges, span, color, label) { plot.label(ctx, label, 8, y + h / 2 + 4, { size: 12, weight: 800, color }); ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.beginPath(); let v = edges.v0; ctx.moveTo(X(0), y + (v ? 0 : h)); edges.list.forEach(t => { if (t > span) return; ctx.lineTo(X(t), y + (v ? 0 : h)); v = 1 - v; ctx.lineTo(X(t), y + (v ? 0 : h)); }); ctx.lineTo(X(span), y + (v ? 0 : h)); ctx.stroke(); }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill">16 MHz</span><span class="ht-pill b">÷${S.N}</span><span class="ht-pill">${S.bits}-bit</span>`;
      side.innerHTML = '';
      if (fr.ph === 'pre') {
        const cyc = 64, X = k => 110 + k / cyc * 860;
        plot.label(ctx, 'CPU clock', 8, 60, { size: 12, weight: 800, color: '#64748b' });
        ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1.5; ctx.beginPath(); for (let k = 0; k < cyc; k++) { ctx.moveTo(X(k), 70); ctx.lineTo(X(k), 40); ctx.lineTo(X(k + 0.5), 40); ctx.lineTo(X(k + 0.5), 70); ctx.lineTo(X(k + 1), 70); } ctx.stroke();
        plot.label(ctx, `÷${S.N} ticks`, 8, 140, { size: 12, weight: 800, color: '#ca8a04' });
        let n = 0; if (S.N <= cyc) for (let k = 0; k < cyc; k += S.N) { ctx.fillStyle = '#ca8a04'; ctx.fillRect(X(k), 115, Math.max(3, X(0.5) - X(0)), 30); plot.label(ctx, String(n++), X(k) + 4, 170, { size: 12, mono: true, weight: 800, color: '#2563eb' }); }
        else plot.label(ctx, `one tick every ${S.N} cycles — the next tick is ${S.N - cyc} cycles beyond this window`, 120, 140, { size: 13, color: '#ca8a04', weight: 700 });
        plot.label(ctx, 'TCNT', 8, 172, { size: 12, weight: 800, color: '#2563eb' });
        plot.label(ctx, `64 clock cycles = 4 µs shown`, 110, 210, { size: 12, color: th.muted });
        side.innerHTML = `<table class="data"><thead><tr><th>prescaler N</th><th>tick</th><th>8-bit overflow</th><th>16-bit overflow</th></tr></thead><tbody>${T.PRESCALERS.map(N => `<tr><td class="${N === S.N ? 'hl' : ''}">${N}</td><td>${tm(T.tick(N))}</td><td>${tm(T.overflow(N, 8))}</td><td>${tm(T.overflow(N, 16))}</td></tr>`).join('')}</tbody></table>`;
        calc.textContent = `tick = N / f_clk = ${S.N} / 16 000 000 = ${tm(T.tick(S.N))}`; return;
      }
      if (fr.ph === 'normal' || fr.ph === 'ctc') {
        const top = fr.ph === 'normal' ? max() : S.ocr, per = fr.ph === 'normal' ? T.overflow(S.N, S.bits) : T.ctc(S.N, S.ocr), span = per * 3.5;
        const A = axesT(ctx, { x: 110, y: 20, w: 860, h: 200 }, span, max(), 'TCNT');
        if (fr.ph === 'ctc') { plot.line(ctx, [[A.X(0), A.Y(S.ocr)], [A.X(span), A.Y(S.ocr)]], '#7c3aed', 1.5, [6, 4]); plot.label(ctx, `OCR = ${S.ocr}`, A.X(span) - 4, A.Y(S.ocr) - 6, { size: 11, align: 'right', color: '#7c3aed', weight: 800 }); }
        saw(ctx, A, per, top, span, '#2563eb');
        const ev = []; for (let t = per; t <= span; t += per) ev.push(t);
        ev.forEach(t => { plot.line(ctx, [[A.X(t), A.Y(0)], [A.X(t), 280]], '#dc2626', 1, [3, 3]); ctx.fillStyle = '#dc2626'; ctx.fillRect(A.X(t), 268, 6, 14); });
        plot.label(ctx, fr.ph === 'normal' ? 'TOV → ISR' : 'OCF → ISR', 8, 280, { size: 12, weight: 800, color: '#dc2626' });
        if (fr.ph === 'ctc') digital(ctx, A.X, 305, 30, { v0: 0, list: ev }, span, '#16a34a', 'OC pin');
        calc.textContent = fr.ph === 'normal' ? `period = 2^${S.bits} × ${S.N} / 16 MHz = ${tm(per)}  →  ${hz(1 / per)}` : `period = (OCR + 1) × N / f = ${S.ocr + 1} × ${S.N} / 16 MHz = ${tm(per)}  →  ${hz(1 / per)};  toggled pin ${hz(1 / per / 2)}`;
        return;
      }
      if (fr.ph === 'isr') {
        const per = T.ctc(S.N, S.ocr), span = per * 4, X = t => 110 + t / span * 860, d = S.isrUs * 1e-6;
        const TL = T.isrTimeline(per, d, span);
        plot.label(ctx, 'main loop', 8, 50, { size: 12, weight: 800, color: '#2563eb' }); plot.label(ctx, 'ISR', 8, 90, { size: 12, weight: 800, color: '#dc2626' });
        ctx.fillStyle = VCS.rgba('#2563eb', 0.6); ctx.fillRect(X(0), 34, 860, 24);
        TL.seg.forEach(([a, b]) => { ctx.fillStyle = plot.theme().surface; ctx.fillRect(X(a), 34, Math.max(1.5, X(b) - X(a)), 24); ctx.fillStyle = '#dc2626'; ctx.fillRect(X(a), 76, Math.max(2, X(b) - X(a)), 24); });
        for (let t = 0; t <= span + 1e-12; t += span / 5) plot.label(ctx, tm(t), X(t), 120, { size: 10, align: 'center', color: th.muted });
        // polling vs interrupt latency over 100 ms of random events
        const ev = T.events(4), Lt = T.latency(ev, S.poll, 0.002), X2 = t => 110 + t / 100 * 860;
        plot.label(ctx, `events`, 8, 170, { size: 12, weight: 800, color: '#0f766e' }); plot.label(ctx, `poll ${S.poll} ms`, 8, 210, { size: 12, weight: 800, color: '#ca8a04' }); plot.label(ctx, 'interrupt', 8, 250, { size: 12, weight: 800, color: '#7c3aed' });
        for (let t = 0; t <= 100; t += S.poll) plot.point(ctx, X2(t), 205, 'circle', '#ca8a04', 2.5);
        Lt.forEach(e => { plot.point(ctx, X2(e.t), 165, 'triangle', '#0f766e', 6); ctx.fillStyle = VCS.rgba('#ca8a04', 0.55); ctx.fillRect(X2(e.t), 196, Math.max(2, X2(e.t + e.poll) - X2(e.t)), 18); ctx.fillStyle = '#7c3aed'; ctx.fillRect(X2(e.t), 236, 2, 18); });
        for (let t = 0; t <= 100; t += 20) plot.label(ctx, t + ' ms', X2(t), 280, { size: 10, align: 'center', color: th.muted });
        const avg = Lt.reduce((s, e) => s + e.poll, 0) / Lt.length, worst = Math.max(...Lt.map(e => e.poll));
        side.innerHTML = `<table class="data"><thead><tr><th></th><th>average latency</th><th>worst latency</th><th>CPU cost</th></tr></thead><tbody><tr><td>Polling every ${S.poll} ms</td><td>${r3(avg)} ms</td><td class="bad">${r3(worst)} ms</td><td>check runs ${r3(1000 / S.poll)}×/s even with no events</td></tr><tr><td>Interrupt</td><td class="ok">≈ 2 µs</td><td class="ok">≈ 2 µs (+ time interrupts are disabled)</td><td>only when an event occurs</td></tr></tbody></table>`;
        calc.textContent = `CPU load = ISR time / period = ${S.isrUs} µs / ${tm(per)} = ${r3(TL.load * 100)}%${TL.load >= 1 ? '  — the ISR never finishes before the next one: the main loop starves!' : ''}`;
        return;
      }
      if (fr.ph === 'pwm') {
        const P = T.pwm(S.N, S.duty), per = 1 / P.freq, span = per * 3;
        const A = axesT(ctx, { x: 110, y: 20, w: 720, h: 180 }, span, 255, 'TCNT');
        plot.line(ctx, [[A.X(0), A.Y(S.duty)], [A.X(span), A.Y(S.duty)]], '#7c3aed', 1.5, [6, 4]); plot.label(ctx, `OCR = ${S.duty}`, A.X(span) - 4, A.Y(S.duty) - 6, { size: 11, align: 'right', color: '#7c3aed', weight: 800 });
        saw(ctx, A, per, 255, span, '#2563eb');
        const hi = P.duty * per, list = []; for (let t = 0; t < span; t += per) list.push(t + hi, t + per);
        digital(ctx, A.X, 250, 44, { v0: 1, list: list.slice(0, -1) }, span, '#16a34a', 'pin');
        const ya = 294 - P.duty * 44; plot.line(ctx, [[A.X(0), ya], [A.X(span), ya]], '#dc2626', 2, [4, 3]); plot.label(ctx, `avg ${r3(P.vavg)} V`, A.X(span) + 6, ya + 4, { size: 11, color: '#dc2626', weight: 800 });
        const b = Math.round(P.duty * 255); ctx.fillStyle = `rgb(255,${180 + Math.round(P.duty * 60)},${Math.round(P.duty * 60)})`; ctx.globalAlpha = 0.15 + 0.85 * P.duty; ctx.beginPath(); ctx.arc(915, 110, 50, 0, 7); ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = th.axis; ctx.beginPath(); ctx.arc(915, 110, 50, 0, 7); ctx.stroke();
        plot.label(ctx, 'LED', 915, 186, { size: 12, align: 'center', weight: 800 }); void b;
        calc.textContent = `f = 16 MHz / (${S.N} × 256) = ${hz(P.freq)};  duty = (${S.duty} + 1)/256 = ${r3(P.duty * 100)}%;  V_avg = ${r3(P.duty)} × 5 V = ${r3(P.vavg)} V`;
        return;
      }
      const D = T.design(S.target, S.bits);
      const ok = D.rows.filter(r => r.ok); const W = 820, x0 = 120;
      D.rows.forEach((r, k) => { const y = 30 + k * 56; plot.label(ctx, `÷${r.N}`, x0 - 12, y + 20, { size: 14, weight: 800, align: 'right' }); const frac = Math.min(1, Math.max(0, r.top) / max()); ctx.fillStyle = r.ok ? (r === D.best ? '#16a34a' : VCS.rgba('#2563eb', 0.6)) : 'rgba(220,38,38,.3)'; ctx.fillRect(x0, y, Math.max(3, frac * W), 30); plot.label(ctx, r.ok ? `OCR ${r.top} → ${hz(r.act)} (${r.err === 0 ? 'exact' : (r.err > 0 ? '+' : '') + r3(r.err) + '%'})` : `OCR ${r.top} > ${max()} — does not fit`, x0 + 8, y + 20, { size: 12, weight: r === D.best ? 800 : 500, color: r.ok && r === D.best ? '#fff' : th.text }); });
      plot.label(ctx, `bar = OCR as a fraction of the ${S.bits}-bit range (0…${max()})`, x0, 330, { size: 11, color: th.muted });
      side.innerHTML = `<table class="data"><thead><tr><th>N</th><th>OCR = 16e6/(N·f) − 1</th><th>fits?</th><th>actual</th><th>error</th></tr></thead><tbody>${D.rows.map(r => `<tr><td class="${r === D.best ? 'hl' : ''}">${r.N}</td><td>${r.top}</td><td class="${r.ok ? 'ok' : 'bad'}">${r.ok ? 'yes' : 'no'}</td><td>${r.ok ? hz(r.act) : '—'}</td><td>${r.ok ? r3(r.err) + '%' : '—'}</td></tr>`).join('')}</tbody></table>`;
      calc.textContent = D.best ? `choose N = ${D.best.N}, OCR = ${D.best.top}: 16 000 000 / (${D.best.N} × ${D.best.top + 1}) = ${hz(D.best.act)}` : `no prescaler fits — use a ${S.bits === 8 ? '16-bit timer' : 'postscaler or software counter'}`;
      void ok;
    }
    const row = kit.h('div', { class: 'lp-row' }); ed.appendChild(row);
    row.appendChild(kit.h('span', { class: 'sim-cap' }, 'Prescaler'));
    const pb = {};
    T.PRESCALERS.forEach(N => { const b = kit.h('button', { class: 'btn btn-sm' + (N === S.N ? ' on' : ''), type: 'button' }, '÷' + N); pb[N] = b; b.addEventListener('click', () => { S.N = N; Object.entries(pb).forEach(([k, x]) => x.classList.toggle('on', +k === N)); kit.setFrames(build(), true); }); row.appendChild(b); });
    row.appendChild(kit.h('span', { class: 'sim-cap' }, 'Width'));
    const bb = {};
    [8, 16].forEach(n => { const b = kit.h('button', { class: 'btn btn-sm' + (n === S.bits ? ' on' : ''), type: 'button' }, n + '-bit'); bb[n] = b; b.addEventListener('click', () => { S.bits = n; Object.entries(bb).forEach(([k, x]) => x.classList.toggle('on', +k === n)); drawSliders(); kit.setFrames(build(), true); }); row.appendChild(b); });
    const row2 = kit.h('div', { class: 'lp-row' }); ed.appendChild(row2);
    row2.appendChild(kit.h('span', { class: 'sim-cap' }, 'Design target'));
    [1, 50, 500, 1000, 38000].forEach(f => { const b = kit.h('button', { class: 'btn btn-sm', type: 'button' }, hz(f)); b.addEventListener('click', () => { S.target = f; kit.setFrames(build(), true); kit.goTo(5); }); row2.appendChild(b); });
    function drawSliders() {
      ctrl.innerHTML = '';
      const sl = (label, k, a, b, st) => kit.slider(ctrl, label, a, b, st, S[k], v => { S[k] = Math.round(v); kit.setFrames(build(), true); });
      sl('CTC compare value OCR', 'ocr', 0, max(), 1); sl('PWM compare OCR (duty)', 'duty', 0, 255, 1); sl('ISR duration (µs)', 'isrUs', 5, 3000, 5); sl('polling period (ms)', 'poll', 1, 30, 1);
    }
    drawSliders();
    return { frames: build(), render };
  });
})();
