/* VisualCS simulation — build a practical sensor transfer curve error by error and calibrate it; accuracy vs precision with a moving average; series/parallel reliability over time */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('sensors-reliability', function (kit) {
    const S = VCS.sens, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 360, 'Sensor output against input, repeated readings, or reliability over time');
    const side = kit.h('div', { class: 'gt-side', style: 'overflow-x:auto' }); kit.stage.appendChild(side);
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sliders' }); kit.below.appendChild(ctrl);
    const P = { ...S.PRESET }, st = { x1: 0, x2: 100, k: 8, years: 1, n: 1, mttr: 48 };
    let mode = 'curve';
    const f = (v, d = 3) => String(Math.round(v * Math.pow(10, d)) / Math.pow(10, d));
    const STEPS = [['ideal', 'Ideal: 10 mV/°C, through zero'], ['gain', 'Offset and gain error'], ['bow', 'Non-linearity'], ['range', 'Dead-band and saturation'], ['hyst', 'Hysteresis'], ['noise', 'Noise'], ['cal', 'Two-point calibration']];
    const pick = upto => { const on = k => STEPS.findIndex(s => s[0] === k) <= upto; return { gain: on('gain') ? P.gain : 0.01, offset: on('gain') ? P.offset : 0, bow: on('bow') ? P.bow : 0, dead: on('range') ? P.dead : 0, sat: on('range') ? P.sat : 5, hyst: on('hyst') ? P.hyst : 0, noise: on('noise') ? P.noise : 0 }; };
    function build() {
      if (mode === 'curve') return STEPS.map(([k, t], j) => {
        const Q = pick(j), cal = S.calibrate(Q, st.x1, st.x2);
        const x = { ideal: 'A perfect sensor: output = 0.01 V × input, a straight line through the origin over its whole range.', gain: `Offset ${f(P.offset)} V shifts the line up; sensitivity ${f(P.gain * 1000, 2)} mV/°C instead of 10 tilts it. Read with the ideal formula, 26 °C shows as ${f(S.out(26, Q) / 0.01, 1)} °C.`, bow: 'The response bends: even a fitted straight line cannot follow it exactly. Non-linearity is quoted as the worst deviation from the best line, as % of span.', range: `Below ${P.dead} °C nothing changes (dead-band); above ${f((P.sat - P.offset) / P.gain, 0)} °C the output is stuck at ${P.sat} V (saturation) — readings there are meaningless.`, hyst: `Rising (solid) and falling (dashed) inputs give different outputs, ${P.hyst} °C apart — the sensor “remembers” where it came from.`, noise: `Random noise of σ = ${f(P.noise * 1000, 1)} mV (≈ ${f(P.noise / 0.01, 1)} °C) scatters every reading.`, cal: `Read two references (${st.x1} °C and ${st.x2} °C), fit m and b, and correct every reading with x̂ = (y − b)/m. Worst error falls from ${f(cal.rawMax, 1)} °C to ${f(cal.corMax, 1)} °C — what remains is non-linearity, dead-band and hysteresis that a straight line cannot fix.` }[k];
        return { s: k === 'cal' ? 1 : 0, j, k, t: k === 'cal' ? `Calibrated: worst error ${f(cal.rawMax, 1)} °C → ${f(cal.corMax, 1)} °C` : t, x, end: k === 'cal' };
      });
      if (mode === 'acc') {
        const R = S.repeat(P, 40, 120, 9, st.k);
        return [
          { s: 2, j: 0, t: `120 readings of a constant 40 °C: mean ${f(R.r.mean, 2)}, σ ${f(R.r.sd, 2)} °C`, x: `Bias (mean − true) = ${f(R.r.bias, 2)} °C is the accuracy error; σ is the precision. The histogram shows the spread around a centre that is not 40.` },
          { s: 3, j: 1, t: `Moving average of ${st.k}: σ ${f(R.r.sd, 2)} → ${f(R.f.sd, 2)} °C, bias unchanged`, x: `Averaging k samples divides random noise by about √k = ${f(Math.sqrt(st.k), 2)}. The bias stays at ${f(R.f.bias, 2)} °C — filtering cannot fix accuracy; only calibration can.` },
          { s: 2, j: 2, t: 'Accuracy vs precision', x: 'Four sensors measuring the same 40 °C. Accuracy is about where the cluster is centred; precision is about how tight it is.', end: true }
        ];
      }
      const sys = S.system(blocks(), st.years * 8760);
      return [
        { s: 4, j: 0, t: `Series chain: R(${st.years} y) = ${sys.parts.map(p => f(p.Rb)).join(' × ')} = ${f(sys.R)}`, x: 'Every block must work, so reliabilities multiply. Each block’s R(t) = e^(−t/MTBF). The system is weaker than its weakest part.' },
        { s: 4, j: 1, t: 'Reliability decays with time', x: 'Curves R(t) for each block and for the system over 10 years. The system curve is always below every block.' },
        { s: 5, j: 2, t: st.n > 1 ? `${st.n} sensors in parallel: sensor block ${f(sys.parts[0].Ru)} → ${f(sys.parts[0].Rb)}, system ${f(sys.R)}` : 'Add redundant sensors with the slider', x: 'A parallel block fails only if all its units fail: R = 1 − (1 − R_unit)ⁿ. Watch which block becomes the weakest link next — adding a third sensor helps far less than the second.' },
        { s: 5, j: 3, t: `Availability with MTTR ${st.mttr} h`, x: 'Availability = MTBF / (MTBF + MTTR): the fraction of time each block is working if failures are repaired. Faster repair matters as much as rarer failure.', end: true }
      ];
    }
    const blocks = () => S.BLOCKS.map((b, i) => (i ? b : { ...b, n: st.n }));
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(); side.innerHTML = '';
      if (mode === 'curve') {
        const Q = pick(fr.j), cal = S.calibrate(Q, st.x1, st.x2), cal2 = fr.k === 'cal';
        const box = cal2 ? { x: 80, y: 20, w: 520, h: 290 } : { x: 80, y: 20, w: 860, h: 290 };
        const A = plot.axes(ctx, box, [0, 130], [0, 1.4], { xlabel: 'true temperature (°C)', ylabel: 'output (V)', xticks: 13, yticks: 7, xfmt: v => String(Math.round(v)), yfmt: v => f(v, 1) });
        plot.line(ctx, [[A.X(0), A.Y(0)], [A.X(130), A.Y(1.3)]], '#94a3b8', 1.5, [6, 5]); plot.label(ctx, 'ideal', A.X(118), A.Y(1.18) - 8, { size: 11, color: '#64748b' });
        const pts = d => { const a = []; for (let x = 0; x <= 130; x += 0.5) a.push([A.X(x), A.Y(S.out(x, Q, d))]); return a; };
        if (fr.k === 'noise' || cal2) { const r = VCS.rng(5); for (let x = 0; x <= 130; x += 1.3) plot.point(ctx, A.X(x), A.Y(S.out(x, Q, 1, r)), 'circle', '#2563eb', 2.5, { alpha: 0.6 }); }
        plot.line(ctx, pts(1), '#2563eb', 2.5);
        if (Q.hyst) plot.line(ctx, pts(-1), '#db2777', 2, [6, 4]);
        if (fr.k === 'range') { ctx.fillStyle = 'rgba(220,38,38,.08)'; ctx.fillRect(A.X(0), box.y, A.X(P.dead) - A.X(0), box.h); const xs = (P.sat - P.offset) / P.gain; ctx.fillRect(A.X(xs), box.y, A.X(130) - A.X(xs), box.h); plot.label(ctx, 'dead-band', A.X(0) + 4, box.y + 14, { size: 11, color: '#dc2626', weight: 700 }); plot.label(ctx, 'saturated', A.X(xs) + 6, box.y + 14, { size: 11, color: '#dc2626', weight: 700 }); }
        if (cal2) {
          [st.x1, st.x2].forEach(x => { plot.point(ctx, A.X(x), A.Y(S.out(x, { ...Q, noise: 0 })), 'diamond', '#16a34a', 9); });
          plot.line(ctx, [[A.X(0), A.Y(cal.b)], [A.X(130), A.Y(cal.b + cal.m * 130)]], '#16a34a', 2, [3, 3]);
          const E = plot.axes(ctx, { x: 680, y: 20, w: 290, h: 290 }, [0, 100], [-12, 12], { xlabel: 'true °C', ylabel: 'error (°C)', xticks: 5, yticks: 6, xfmt: v => String(Math.round(v)), yfmt: v => String(Math.round(v)) });
          plot.line(ctx, [[E.X(0), E.Y(0)], [E.X(100), E.Y(0)]], '#94a3b8', 1);
          plot.line(ctx, cal.errs.map(e => [E.X(e.x), E.Y(Math.max(-12, Math.min(12, e.raw)))]), '#dc2626', 2); plot.line(ctx, cal.errs.map(e => [E.X(e.x), E.Y(Math.max(-12, Math.min(12, e.cor)))]), '#16a34a', 2.5);
          plot.label(ctx, 'raw (ideal formula)', 690, 40, { size: 11, color: '#dc2626', weight: 700 }); plot.label(ctx, 'calibrated', 690, 56, { size: 11, color: '#16a34a', weight: 700 });
          calc.textContent = `y(${st.x1}) = ${f(cal.y1)} V, y(${st.x2}) = ${f(cal.y2)} V → m = ${f(cal.m * 1000, 3)} mV/°C, b = ${f(cal.b)} V;  x̂ = (y − ${f(cal.b)}) / ${f(cal.m, 5)}`;
        } else calc.textContent = `y = ${f(Q.offset)} + ${f(Q.gain, 4)}·x${Q.bow ? ` + ${Q.bow}·x(100 − x)` : ''}${Q.dead ? `, dead-band ${Q.dead} °C` : ''}${Q.sat < 5 ? `, max ${Q.sat} V` : ''}${Q.hyst ? `, hysteresis ±${Q.hyst / 2} °C` : ''}${Q.noise ? `, noise σ ${f(Q.noise * 1000, 1)} mV` : ''}`;
        head.innerHTML = `<span class="ht-pill">Transfer curve</span><span class="ht-pill b">${STEPS[fr.j][1]}</span>`;
        return;
      }
      if (mode === 'acc') {
        const R = S.repeat(P, 40, 120, 9, st.k);
        if (fr.j < 2) {
          const A = plot.axes(ctx, { x: 70, y: 20, w: 640, h: 290 }, [0, 120], [36, 48], { xlabel: 'reading #', ylabel: '°C', xticks: 6, yticks: 6, xfmt: v => String(Math.round(v)), yfmt: v => String(Math.round(v)) });
          plot.line(ctx, [[A.X(0), A.Y(40)], [A.X(120), A.Y(40)]], '#16a34a', 2, [6, 4]); plot.label(ctx, 'true 40 °C', A.X(2), A.Y(40) + 16, { size: 11, color: '#16a34a', weight: 800 });
          plot.line(ctx, R.raw.map((v, k) => [A.X(k), A.Y(v)]), 'rgba(37,99,235,.55)', 1.2);
          if (fr.j === 1) plot.line(ctx, R.flt.map((v, k) => [A.X(k), A.Y(v)]).slice(st.k - 1), '#dc2626', 2.5);
          plot.line(ctx, [[A.X(0), A.Y(R.r.mean)], [A.X(120), A.Y(R.r.mean)]], '#ca8a04', 1.5, [3, 3]); plot.label(ctx, `mean ${f(R.r.mean, 2)}`, A.X(118), A.Y(R.r.mean) - 6, { size: 11, align: 'right', color: '#ca8a04', weight: 800 });
          // histogram
          const cnt = arr => { const c = Array(24).fill(0); arr.forEach(v => { const b = Math.floor((v - 36) / 0.5); if (b >= 0 && b < 24) c[b]++; }); return c; };
          const cmax = Math.max(...cnt(R.raw), ...(fr.j === 1 ? cnt(R.flt.slice(st.k - 1)) : [0]));
          const H = plot.axes(ctx, { x: 760, y: 20, w: 200, h: 290 }, [0, Math.ceil((cmax + 2) / 10) * 10], [36, 48], { xlabel: 'count', xticks: 2, yticks: 6, xfmt: v => String(Math.round(v)), yfmt: v => String(Math.round(v)) });
          const bins = (arr, col) => { const c = cnt(arr); c.forEach((n, b) => { ctx.fillStyle = col; ctx.fillRect(H.X(0), H.Y(36 + (b + 1) * 0.5), H.X(n) - H.X(0), H.Y(36) - H.Y(36.5) - 1); }); };
          bins(R.raw, 'rgba(37,99,235,.45)'); if (fr.j === 1) bins(R.flt.slice(st.k - 1), 'rgba(220,38,38,.55)');
          side.innerHTML = `<table class="data"><thead><tr><th></th><th>mean</th><th>bias (accuracy)</th><th>σ (precision)</th></tr></thead><tbody><tr><td>raw</td><td>${f(R.r.mean, 2)}</td><td class="bad">${f(R.r.bias, 2)}</td><td>${f(R.r.sd, 3)}</td></tr><tr><td>moving average k = ${st.k}</td><td>${f(R.f.mean, 2)}</td><td class="bad">${f(R.f.bias, 2)}</td><td class="ok">${f(R.f.sd, 3)}</td></tr></tbody></table>`;
          calc.textContent = `σ ratio ${f(R.r.sd / R.f.sd, 2)} vs √${st.k} = ${f(Math.sqrt(st.k), 2)} (successive averages overlap, so they are not independent)`;
        } else {
          const combos = [['accurate + precise', 0, 0.002], ['precise, not accurate', 0.05, 0.002], ['accurate, not precise', 0, 0.012], ['neither', 0.05, 0.012]];
          combos.forEach(([nm, off, nz], k) => { const cx = 130 + k * 245, cy = 170, rr = VCS.rng(30 + k); [90, 60, 30].forEach((rad, j) => plot.circle(ctx, cx, cy, rad, j === 2 ? '#dc2626' : '#94a3b8', { lw: 1.5, fill: j === 2 ? 'rgba(220,38,38,.08)' : null })); for (let n = 0; n < 25; n++) { const dx = off * 1000 + rr.normal() * nz * 1000, dy = off * 600 + rr.normal() * nz * 1000; plot.point(ctx, cx + dx, cy - dy, 'circle', '#2563eb', 4); } plot.label(ctx, nm, cx, 290, { size: 13, align: 'center', weight: 800 }); });
          plot.label(ctx, 'centre = true value', 500, 330, { size: 11, align: 'center', color: th.muted });
          calc.textContent = 'calibration moves the cluster to the centre (accuracy); filtering tightens it (precision)';
        }
        head.innerHTML = `<span class="ht-pill">Accuracy & precision</span><span class="ht-pill b">40 °C reference</span>`;
        return;
      }
      const t = st.years * 8760, sys = S.system(blocks(), t);
      if (fr.j === 0 || fr.j === 2) {
        sys.parts.forEach((p, k) => { const x = 40 + k * 240, cy = 150; const nn = p.n; for (let u = 0; u < nn; u++) { const y = cy - (nn - 1) * 35 + u * 70; ctx.fillStyle = VCS.rgba('#2563eb', 0.12); ctx.strokeStyle = '#2563eb'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(x, y - 26, 180, 52, 10); ctx.fill(); ctx.stroke(); plot.label(ctx, p.name, x + 90, y - 4, { size: 12, weight: 800, align: 'center' }); plot.label(ctx, `MTBF ${p.mtbf.toLocaleString()} h · R ${f(p.Ru)}`, x + 90, y + 14, { size: 10, align: 'center', color: th.muted }); } if (nn > 1) plot.label(ctx, `parallel ${f(p.Rb)}`, x + 90, cy + nn * 35 + 10, { size: 12, align: 'center', weight: 800, color: '#16a34a' }); if (k < 3) plot.line(ctx, [[x + 180, cy], [x + 240, cy]], '#64748b', 2); });
        const weakest = sys.parts.reduce((a, b) => (b.Rb < a.Rb ? b : a));
        plot.label(ctx, `System R(${st.years} y) = ${f(sys.R)}   ·   weakest link: ${weakest.name} (${f(weakest.Rb)})`, 40, 320, { size: 14, weight: 800, color: '#7c3aed' });
      } else if (fr.j === 1) {
        const A = plot.axes(ctx, { x: 70, y: 20, w: 860, h: 290 }, [0, 10], [0, 1], { xlabel: 'years', ylabel: 'R(t)', xticks: 10, yticks: 5, xfmt: v => String(Math.round(v)), yfmt: v => f(v, 1) });
        const cols = ['#16a34a', '#2563eb', '#ca8a04', '#64748b'];
        blocks().forEach((b, k) => { const pts = []; for (let y = 0; y <= 10; y += 0.1) pts.push([A.X(y), A.Y(S.parallel(Array(b.n).fill(S.R(y * 8760, b.mtbf))))]); plot.line(ctx, pts, cols[k], 2); plot.label(ctx, b.name, A.X(10) - 4, A.Y(S.parallel(Array(b.n).fill(S.R(87600, b.mtbf)))) - 6, { size: 11, align: 'right', color: cols[k], weight: 700 }); });
        const sp = []; for (let y = 0; y <= 10; y += 0.1) sp.push([A.X(y), A.Y(S.system(blocks(), y * 8760).R)]); plot.line(ctx, sp, '#7c3aed', 3.5); plot.label(ctx, 'system', A.X(10) - 4, A.Y(S.system(blocks(), 87600).R) - 8, { size: 12, align: 'right', color: '#7c3aed', weight: 800 });
        plot.line(ctx, [[A.X(st.years), A.Y(0)], [A.X(st.years), A.Y(1)]], '#dc2626', 1.5, [4, 4]);
      } else {
        const rows = blocks().map(b => ({ ...b, A: S.availability(b.mtbf, st.mttr) }));
        rows.forEach((b, k) => { const y = 40 + k * 64, w = (b.A - 0.999) / 0.001 * 700; ctx.fillStyle = '#2563eb'; ctx.fillRect(220, y, Math.max(3, w), 34); plot.label(ctx, b.name, 210, y + 22, { size: 13, weight: 800, align: 'right' }); plot.label(ctx, f(b.A * 100, 4) + '%', 228 + Math.max(3, w), y + 22, { size: 12, weight: 800 }); });
        plot.label(ctx, 'bar scale: 99.9% → 100%', 220, 320, { size: 11, color: th.muted });
      }
      side.innerHTML = `<table class="data"><thead><tr><th>block</th><th>MTBF (h)</th><th>units</th><th>R unit</th><th>R block</th><th>availability (MTTR ${st.mttr} h)</th></tr></thead><tbody>${sys.parts.map(p => `<tr><td>${p.name}</td><td>${p.mtbf.toLocaleString()}</td><td>${p.n}</td><td>${f(p.Ru, 4)}</td><td>${f(p.Rb, 4)}</td><td>${f(S.availability(p.mtbf, st.mttr) * 100, 3)}%</td></tr>`).join('')}<tr><td><b>system (series)</b></td><td></td><td></td><td></td><td class="hl">${f(sys.R, 4)}</td><td></td></tr></tbody></table>`;
      calc.textContent = `R(t) = e^(−t/MTBF), t = ${st.years} × 8760 = ${t.toLocaleString()} h;  parallel 1 − (1 − R)^${st.n};  series ∏`;
      head.innerHTML = `<span class="ht-pill">Reliability</span><span class="ht-pill b">${st.years} year${st.years === 1 ? '' : 's'}</span><span class="ht-pill">${st.n} sensor${st.n > 1 ? 's' : ''}</span>`;
    }
    function sliders() {
      ctrl.innerHTML = '';
      const sl = (label, obj, k, a, b, s) => kit.slider(ctrl, label, a, b, s, obj[k], v => { obj[k] = v; kit.setFrames(build(), true); });
      if (mode === 'curve') { sl('offset (V)', P, 'offset', -0.1, 0.15, 0.005); sl('sensitivity (V/°C)', P, 'gain', 0.008, 0.012, 0.0001); sl('non-linearity (bow)', P, 'bow', 0, 0.00004, 0.000002); sl('dead-band (°C)', P, 'dead', 0, 15, 1); sl('hysteresis (°C)', P, 'hyst', 0, 10, 0.5); sl('noise σ (V)', P, 'noise', 0, 0.02, 0.001); sl('calibration point 1 (°C)', st, 'x1', 0, 60, 5); sl('calibration point 2 (°C)', st, 'x2', 40, 100, 5); }
      else if (mode === 'acc') { sl('moving-average window k', st, 'k', 1, 32, 1); sl('noise σ (V)', P, 'noise', 0.001, 0.02, 0.001); sl('offset (V)', P, 'offset', -0.1, 0.15, 0.005); }
      else { sl('mission time (years)', st, 'years', 0.5, 10, 0.5); sl('redundant sensors', st, 'n', 1, 3, 1); sl('MTTR (hours)', st, 'mttr', 1, 500, 1); }
    }
    kit.caption('View');
    const mb = {};
    const setMode = m => { mode = m; Object.entries(mb).forEach(([x, b]) => b.classList.toggle('on', x === m)); sliders(); kit.setFrames(build(), false); };
    mb.curve = kit.button('Transfer curve', () => setMode('curve'));
    mb.acc = kit.button('Accuracy & precision', () => setMode('acc'));
    mb.rel = kit.button('Reliability', () => setMode('rel'));
    mb.curve.classList.add('on');
    sliders();
    return { frames: build(), render };
  });
})();
