/* VisualCS simulation — sample, quantise and encode a sine; then convert one voltage with flash, ramp, tracking, SAR and dual-slope converters clock by clock; aliasing */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('adc-conversion', function (kit) {
    const A = VCS.adc, plot = VCS.plot, VREF = 5;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 360, 'Analog signal, sampled and quantised values, and converter search steps');
    const side = kit.h('div', { class: 'gt-side', style: 'overflow-x:auto' }); kit.stage.appendChild(side);
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sliders' }); kit.below.appendChild(ctrl);
    const S = { vin: 3.3, bits: 4, prev: 1.2, f: 50, fs: 600 };
    const r = (v, d = 3) => String(Math.round(v * Math.pow(10, d)) / Math.pow(10, d));
    const bin = c => c.toString(2).padStart(S.bits, '0');
    const sig = () => ({ f: S.f, fs: S.fs, n: S.bits, vref: VREF, off: 2.5, amp: 2.2, dur: 2 / S.f });
    function build() {
      const q = A.quantise(S.vin, S.bits, VREF), sr = A.sar(S.vin, S.bits, VREF), rp = A.ramp(S.vin, S.bits, VREF), pc = A.quantise(S.prev, S.bits, VREF).code, tr = A.tracking(S.vin, S.bits, VREF, pc), ds = A.dualSlope(S.vin, S.bits, VREF), al = A.alias(S.f, S.fs);
      return [
        { s: 0, ph: 'sample', t: `Sample and hold: ${S.fs} samples/s of a ${S.f} Hz signal`, x: 'At each sampling instant the switch closes briefly and the capacitor captures the voltage; it is then held flat while the converter works. Between samples the ADC knows nothing about the signal.' },
        { s: 1, ph: 'quant', t: `Quantise: ${A.levels(S.bits)} levels of Q = ${r(A.lsb(S.bits, VREF) * 1000, 1)} mV`, x: `Each held voltage is truncated to the level below it. The error (lower plot) is always between 0 and one step Q = 5 V / 2^${S.bits}. More bits → finer steps → smaller error.` },
        { s: 2, ph: 'encode', t: `Encode: each level becomes a ${S.bits}-bit number`, x: 'The level number is the digital output. Firmware converts back to volts with V ≈ code × Q.' },
        { s: 3, ph: 'flash', t: `Flash: ${A.levels(S.bits) - 1} comparators fire at once → ${q.code} in 1 clock`, x: 'A resistor ladder makes every reference level; each comparator outputs 1 if V_in is at or above its level. The column of 1s (a thermometer code) is converted to binary by a priority encoder.' },
        { s: 3, ph: 'ramp', t: `Ramp: count 0, 1, 2 … until the DAC passes V_in → ${rp.code} after ${rp.cycles} clocks`, x: 'One comparator and a DAC. Every conversion starts from 0, so the time grows with the input voltage — up to 2ⁿ clocks near full scale.' },
        { s: 3, ph: 'track', t: `Tracking: from the previous code ${pc} → ${tr.code} in ${tr.cycles} clock${tr.cycles === 1 ? '' : 's'}`, x: 'An up/down counter starts from the last result and steps towards the new input. Fast when the signal changes slowly, slow after a big jump. Move “previous reading” to see.' },
        { s: 3, ph: 'sar', t: `SAR: binary search → ${sr.code} = ${bin(sr.code)} in ${S.bits} clocks`, x: 'Each clock sets the next bit to 1, converts the trial code with the DAC and keeps the bit only if the DAC voltage does not exceed V_in. The search halves the interval every step.' },
        { s: 3, ph: 'dual', t: `Dual slope: integrate ${2 ** S.bits} clocks, discharge ${ds.code} clocks → ${ds.code}`, x: 'Phase 1 charges the integrator from V_in for a fixed 2ⁿ clocks (slope ∝ V_in). Phase 2 discharges it with −V_ref at a fixed slope and counts until it reaches zero: the count is proportional to V_in. Noise averages out during integration.' },
        { s: 5, ph: 'alias', t: S.fs > 2 * S.f ? `fs = ${S.fs} Hz > 2 × ${S.f} Hz: the samples follow the signal` : `Aliasing: ${S.f} Hz sampled at ${S.fs} Hz looks like ${r(al, 2)} Hz`, x: `The sampling theorem needs fs > 2 f = ${2 * S.f} Hz. Below that, the samples fit a slower sinusoid at |f − k·fs| = ${r(al, 2)} Hz just as well — and the ADC cannot tell them apart. Slide the sampling rate down to see the ghost wave.` },
        { s: 4, ph: 'compare', t: 'Conversion time of each architecture', x: `For V_in = ${S.vin} V at ${S.bits} bits. Flash wins on speed but needs 2ⁿ − 1 comparators; SAR needs n clocks with one comparator; ramp and dual slope grow with 2ⁿ.`, end: true }
      ];
    }
    const box = { x: 90, y: 20, w: 860, h: 200 };
    function vAxes(ctx, xr, xl, xfmt, b = box, xt = 5) { return plot.axes(ctx, b, xr, [0, VREF], { xlabel: xl, ylabel: 'volts', xticks: xt, yticks: 5, xfmt, yfmt: v => r(v, 1) }); }
    function levelsGrid(ctx, Ax, xr, b = box) { const Q = A.lsb(S.bits, VREF); if (S.bits > 6) return; for (let k = 1; k < A.levels(S.bits); k++) plot.line(ctx, [[Ax.X(xr[0]), Ax.Y(k * Q)], [Ax.X(xr[1]), Ax.Y(k * Q)]], 'rgba(148,163,184,.45)', 1, [2, 4]); if (S.bits <= 4) for (let k = 0; k < A.levels(S.bits); k++) plot.label(ctx, bin(k), b.x + b.w + 6, Ax.Y((k + 0.5) * Q) + 4, { size: 10, mono: true, color: '#64748b' }); }
    function vinLine(ctx, Ax, x0, x1) { plot.line(ctx, [[Ax.X(x0), Ax.Y(S.vin)], [Ax.X(x1), Ax.Y(S.vin)]], '#16a34a', 2, [6, 4]); plot.label(ctx, `V_in ${S.vin} V`, Ax.X(x0) + 6, Ax.Y(S.vin) - 6, { size: 11, color: '#16a34a', weight: 800 }); }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, q = A.quantise(S.vin, S.bits, VREF);
      head.innerHTML = `<span class="ht-pill">${S.bits}-bit</span><span class="ht-pill b">Q = ${r(A.lsb(S.bits, VREF) * 1000, 1)} mV</span><span class="ht-pill">V_ref 5 V</span>`;
      side.innerHTML = '';
      if (['sample', 'quant', 'encode', 'alias'].includes(fr.ph)) {
        const o = sig(), sm = A.sampleSine(o), dur = o.dur, ms = v => r(v * 1000, 1) + ' ms';
        const b = fr.ph === 'quant' ? { x: 90, y: 20, w: 860, h: 190 } : box;
        const Ax = vAxes(ctx, [0, dur], 'time', ms, b);
        if (fr.ph === 'quant') levelsGrid(ctx, Ax, [0, dur], b);
        const pts = []; for (let k = 0; k <= 400; k++) { const t = k / 400 * dur; pts.push([Ax.X(t), Ax.Y(o.off + o.amp * Math.sin(2 * Math.PI * o.f * t))]); }
        plot.line(ctx, pts, '#94a3b8', 2);
        if (fr.ph === 'alias') {
          const fa = A.alias(S.f, S.fs), k = Math.round(S.f / S.fs), sgn = S.f - k * S.fs >= 0 ? 1 : -1;
          if (S.fs <= 2 * S.f) { const ap = []; for (let j = 0; j <= 400; j++) { const t = j / 400 * dur; ap.push([Ax.X(t), Ax.Y(o.off + o.amp * sgn * Math.sin(2 * Math.PI * fa * t))]); } plot.line(ctx, ap, '#dc2626', 2.5, [7, 5]); plot.label(ctx, `alias ${r(fa, 2)} Hz`, b.x + 10, b.y + 16, { size: 13, color: '#dc2626', weight: 800 }); }
          sm.forEach(s => plot.point(ctx, Ax.X(s.t), Ax.Y(s.v), 'circle', '#2563eb', 5));
          calc.textContent = `Nyquist: fs must exceed 2 × ${S.f} = ${2 * S.f} Hz.  f_alias = |${S.f} − ${k} × ${S.fs}| = ${r(fa, 2)} Hz`;
          return;
        }
        const hold = []; sm.forEach((s, k) => { const v = fr.ph === 'sample' ? s.v : s.vq, t1 = k + 1 < sm.length ? sm[k + 1].t : dur; hold.push([Ax.X(s.t), Ax.Y(v)], [Ax.X(t1), Ax.Y(v)]); });
        plot.line(ctx, hold, fr.ph === 'sample' ? '#ca8a04' : '#2563eb', 2.5);
        sm.forEach(s => plot.point(ctx, Ax.X(s.t), Ax.Y(s.v), 'circle', '#ca8a04', 4));
        if (fr.ph === 'quant') {
          const eb = { x: 90, y: 260, w: 860, h: 70 }, E = plot.axes(ctx, eb, [0, dur], [0, A.lsb(S.bits, VREF)], { ylabel: 'error', xticks: 5, xfmt: ms, yticks: 2, yfmt: v => r(v * 1000, 0) + 'mV' });
          sm.forEach(s => { ctx.fillStyle = 'rgba(220,38,38,.6)'; ctx.fillRect(E.X(s.t) - 2, E.Y(s.err), 4, E.Y(0) - E.Y(s.err)); });
          calc.textContent = `Q = 5 / 2^${S.bits} = ${r(A.lsb(S.bits, VREF) * 1000, 2)} mV;  max error ${r(Math.max(...sm.map(s => s.err)) * 1000, 2)} mV (always < Q)`;
        } else if (fr.ph === 'encode') {
          side.innerHTML = `<table class="data"><thead><tr><th>t</th><th>held V</th><th>V / Q</th><th>code</th><th>binary</th><th>code × Q</th></tr></thead><tbody>${sm.slice(0, 12).map(s => `<tr><td>${ms(s.t)}</td><td>${r(s.v)}</td><td>${r(s.v / s.Q, 2)}</td><td class="hl">${s.code}</td><td>${bin(s.code)}</td><td>${r(s.vq)}</td></tr>`).join('')}</tbody></table>`;
          calc.textContent = 'code = ⌊V / Q⌋;  firmware reconstructs V ≈ code × Q';
        } else calc.textContent = `sampling period 1/fs = ${r(1000 / S.fs, 2)} ms; ${sm.length} samples in ${ms(dur)}`;
        return;
      }
      if (fr.ph === 'flash') {
        const F = A.flash(S.vin, S.bits, VREF), shown = F.comps.length > 31 ? null : F.comps;
        const Ax = vAxes(ctx, [0, 1], '', () => '', { x: 90, y: 20, w: 300, h: 300 });
        vinLine(ctx, Ax, 0, 1);
        if (shown) shown.forEach((c, k) => { const y = Ax.Y(c.ref); plot.line(ctx, [[Ax.X(0), y], [Ax.X(1), y]], c.out ? '#16a34a' : '#cbd5e1', 1.5); ctx.fillStyle = c.out ? '#16a34a' : '#e2e8f0'; ctx.fillRect(430, y - 6, 26, 12); plot.label(ctx, String(c.out), 443, y + 4, { size: 10, align: 'center', weight: 800, color: c.out ? '#fff' : '#64748b' }); if (S.bits <= 4) plot.label(ctx, `C${k + 1}: ${r(c.ref, 3)} V`, 470, y + 4, { size: 11, mono: true }); });
        else plot.label(ctx, `${F.comps.length} comparators — too many to draw (that is the problem with flash)`, 430, 170, { size: 13, weight: 800, color: '#dc2626' });
        plot.label(ctx, 'thermometer code → priority encoder', 650, 120, { size: 13, weight: 800 });
        plot.label(ctx, `${F.code} ones → code ${F.code} = ${bin(F.code)}`, 650, 150, { size: 15, weight: 800, color: '#2563eb', mono: true });
        plot.label(ctx, '1 clock', 650, 180, { size: 13, color: '#16a34a', weight: 800 });
        calc.textContent = `${A.levels(S.bits)} − 1 = ${A.levels(S.bits) - 1} comparators; outputs 1 where V_in ≥ k·Q;  code = number of 1s = ${F.code}`;
        return;
      }
      if (['ramp', 'track', 'sar'].includes(fr.ph)) {
        const res = fr.ph === 'ramp' ? A.ramp(S.vin, S.bits, VREF) : fr.ph === 'track' ? A.tracking(S.vin, S.bits, VREF, A.quantise(S.prev, S.bits, VREF).code) : A.sar(S.vin, S.bits, VREF);
        const Q = A.lsb(S.bits, VREF), seq = fr.ph === 'sar' ? res.steps.map(s => s.trial) : res.path, n = Math.max(seq.length, 2);
        const Ax = vAxes(ctx, [0, n], 'clock cycle', v => String(Math.round(v)), box, n <= 10 ? n : 8);
        levelsGrid(ctx, Ax, [0, n]); vinLine(ctx, Ax, 0, n);
        seq.forEach((c, k) => { const keep = fr.ph !== 'sar' || res.steps[k].keep; ctx.fillStyle = keep ? VCS.rgba('#2563eb', 0.55) : 'rgba(220,38,38,.45)'; const x0 = Ax.X(k) + 1, x1 = Ax.X(k + 1) - 1; ctx.fillRect(x0, Ax.Y(c * Q), Math.max(1, x1 - x0), Ax.Y(0) - Ax.Y(c * Q)); if (fr.ph === 'sar' || n <= 24) plot.label(ctx, fr.ph === 'sar' ? bin(c) : String(c), (x0 + x1) / 2, Ax.Y(c * Q) - 5, { size: 10, align: 'center', mono: true, weight: 700 }); });
        if (fr.ph === 'sar') {
          side.innerHTML = `<table class="data"><thead><tr><th>clock</th><th>bit</th><th>trial</th><th>DAC V</th><th>vs V_in</th><th>register</th></tr></thead><tbody>${res.steps.map((s, k) => `<tr><td>${k + 1}</td><td>${s.bit}</td><td>${bin(s.trial)}</td><td>${r(s.vdac)}</td><td class="${s.keep ? 'ok' : 'bad'}">${s.keep ? '≤ keep 1' : '> clear 0'}</td><td>${bin(s.code)}</td></tr>`).join('')}</tbody></table>`;
          calc.textContent = `binary search: ${S.bits} comparisons → ${res.code} = ${bin(res.code)} → ${r(res.code * Q)} V`;
        } else calc.textContent = `${fr.ph === 'ramp' ? 'start 0' : 'start ' + seq[0]} → stop at ${res.code} (last level ≤ V_in): ${res.cycles} clocks`;
        return;
      }
      if (fr.ph === 'dual') {
        const D = A.dualSlope(S.vin, S.bits, VREF), N = A.levels(S.bits), span = N * 2, peak = S.vin / VREF * N;
        const Ax = plot.axes(ctx, box, [0, span], [0, N], { xlabel: 'clock cycles', ylabel: 'integrator', xticks: 4, yticks: 4, xfmt: v => String(Math.round(v)), yfmt: () => '' });
        plot.line(ctx, [[Ax.X(0), Ax.Y(0)], [Ax.X(N), Ax.Y(peak)], [Ax.X(N + D.tmeas), Ax.Y(0)]], '#7c3aed', 3);
        plot.line(ctx, [[Ax.X(0), Ax.Y(0)], [Ax.X(N), Ax.Y(N)], [Ax.X(2 * N), Ax.Y(0)]], 'rgba(148,163,184,.8)', 1.5, [5, 4]);
        plot.line(ctx, [[Ax.X(N), Ax.Y(0)], [Ax.X(N), Ax.Y(N)]], '#ca8a04', 1.5, [3, 3]);
        plot.label(ctx, `fixed ${N} clocks (slope ∝ V_in)`, Ax.X(N / 2), Ax.Y(0) - 8, { size: 11, align: 'center', color: '#ca8a04', weight: 800 });
        plot.label(ctx, `count ${D.code} (slope ∝ V_ref)`, Ax.X(N + D.tmeas / 2), Ax.Y(0) - 8, { size: 11, align: 'center', color: '#7c3aed', weight: 800 });
        plot.label(ctx, 'full scale (grey)', Ax.X(1.5 * N), Ax.Y(N * 0.6), { size: 10, color: '#64748b' });
        calc.textContent = `t_meas / t_fix = V_in / V_ref → count = ${S.vin}/5 × ${N} = ${r(D.tmeas, 2)} → ${D.code};  total ${D.cycles} clocks`;
        return;
      }
      // compare
      const pc = A.quantise(S.prev, S.bits, VREF).code;
      const rows = [['Flash', 1, A.levels(S.bits) - 1], ['SAR', S.bits, 1], ['Tracking (from prev.)', A.tracking(S.vin, S.bits, VREF, pc).cycles, 1], ['Ramp', A.ramp(S.vin, S.bits, VREF).cycles, 1], ['Dual slope', A.dualSlope(S.vin, S.bits, VREF).cycles, 1]];
      const mx = Math.max(...rows.map(x => x[1]));
      rows.forEach(([nm, c], k) => { const y = 30 + k * 58, w = Math.max(4, Math.log10(c + 1) / Math.log10(mx + 1) * 700); ctx.fillStyle = ['#dc2626', '#2563eb', '#0891b2', '#ca8a04', '#7c3aed'][k]; ctx.fillRect(200, y, w, 34); plot.label(ctx, nm, 190, y + 22, { size: 13, weight: 800, align: 'right' }); plot.label(ctx, `${c} clock${c === 1 ? '' : 's'}`, 208 + w, y + 22, { size: 12, weight: 800 }); });
      plot.label(ctx, 'bar length on a log scale', 200, 330, { size: 11, color: '#64748b' });
      side.innerHTML = `<table class="data"><thead><tr><th>converter</th><th>clocks (this V_in)</th><th>worst case</th><th>comparators</th></tr></thead><tbody>${rows.map(([n, c, k]) => `<tr><td>${n}</td><td>${c}</td><td>${n === 'Flash' ? 1 : n === 'SAR' ? S.bits : n === 'Dual slope' ? 2 * A.levels(S.bits) - 1 : A.levels(S.bits)}</td><td>${k}</td></tr>`).join('')}</tbody></table>`;
      calc.textContent = `all give code ${q.code} = ${bin(q.code)} for ${S.vin} V`;
    }
    const sl = (label, k, a, b, st) => kit.slider(ctrl, label, a, b, st, S[k], v => { S[k] = v; kit.setFrames(build(), true); });
    sl('V_in (V)', 'vin', 0, 4.99, 0.01); sl('resolution n (bits)', 'bits', 2, 10, 1); sl('previous reading for tracking (V)', 'prev', 0, 4.99, 0.01); sl('signal frequency f (Hz)', 'f', 5, 200, 1); sl('sampling rate fs (Hz)', 'fs', 10, 2000, 5);
    return { frames: build(), render };
  });
})();
