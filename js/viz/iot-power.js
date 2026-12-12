/* VisualCS simulation — current-vs-time profile of a duty-cycled IoT node, average current, charge shares and battery life for sleep modes, batching and radio choices */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('iot-power', function (kit) {
    const W = VCS.pwr, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 360, 'Current drawn by the node against time over one cycle on a log scale, a zoom on the active burst, and where the charge goes');
    const side = kit.h('div', { class: 'gt-side', style: 'overflow-x:auto' }); kit.stage.appendChild(side);
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ed = kit.h('div', { class: 'lp-panel' }); kit.below.appendChild(ed);
    const ctrl = kit.h('div', { class: 'sliders' }); kit.below.appendChild(ctrl);
    const my = { every: 300, batch: 1, radio: 'wifi', sleep: 'deep', capacity: 2400 };
    const d = v => (v >= 100 ? String(Math.round(v)) : v >= 1 ? String(Math.round(v * 10) / 10) : String(+v.toPrecision(3)));
    const life = h => (h / 24 >= 365 ? d(h / 24 / 365) + ' years' : h / 24 >= 1 ? d(h / 24) + ' days' : d(h) + ' hours');
    const COL = { wake: '#ca8a04', sense: '#2563eb', radio: '#dc2626', sleep: '#64748b' };
    const kind = p => (p.name.startsWith('Wake') ? 'wake' : p.name.startsWith('Sense') ? 'sense' : 'radio');
    const STEP = [0, 1, 3, 4, 5, 5];
    const WHY = [
      'Nothing ever sleeps: the CPU idles at 40 mA between readings. The Wi-Fi burst is tiny by comparison — the baseline is the problem.',
      'Light sleep keeps RAM and wakes in microseconds at ~0.8 mA. Now the Wi-Fi reconnect is about half the charge.',
      'Deep sleep drops the baseline to 10 µA, but each wake reboots (300 ms) and Wi-Fi must reconnect (1.5 s). The radio now takes almost all the charge.',
      'Readings are kept in RTC memory; Wi-Fi connects once per 12 readings. The fixed connection cost is shared — the wakes now matter most.',
      'A BLE advertisement lasts milliseconds: the radio share almost vanishes. Wake-up and sleep current are what is left.',
      'LoRa transmits a small packet slowly but at modest current, reaching kilometres. Similar life to BLE with far greater range.'
    ];
    function build() {
      const fr = W.PRESETS.map((p, k) => ({ s: STEP[k], ph: 'prof', o: { ...p, capacity: 2400 }, t: `${p.name}: ${life(W.profile({ ...p, capacity: 2400 }).hours)}`, x: WHY[k] }));
      fr.push({ s: 2, ph: 'cmp', t: 'Same sensor, same battery, very different lives', x: 'Battery life for each design on a log scale. Each step attacks the largest share of the charge in the step before.' });
      const m = W.profile(my);
      fr.push({ s: 4, ph: 'prof', o: { ...my }, mine: true, t: `Your design: ${life(m.hours)}`, x: 'Use the buttons and sliders below. The biggest bar in the charge split tells you what to change next.', end: true });
      return fr;
    }
    const fmtI = v => (v >= 1 ? d(v) + ' mA' : d(v * 1000) + ' µA');
    function drawProfile(ctx, o) {
      const P = W.profile(o), th = plot.theme(), cyc = P.cycle / 1000;
      // full cycle (log current)
      const A = plot.axes(ctx, { x: 70, y: 20, w: 360, h: 200 }, [0, cyc], [-2, 3], { xlabel: 'time in cycle (s)', ylabel: 'current (mA, log)', xticks: 4, yticks: 5, xfmt: v => d(v), yfmt: v => String(+(10 ** v).toPrecision(1)) });
      const ly = mA => A.Y(Math.log10(Math.max(mA, 0.01)));
      ctx.fillStyle = VCS.rgba(COL.sleep, 0.25); ctx.fillRect(A.X(0), ly(P.sleep.mA), A.X(cyc) - A.X(0), A.Y(-2) - ly(P.sleep.mA));
      plot.line(ctx, [[A.X(0), ly(P.sleep.mA)], [A.X(cyc), ly(P.sleep.mA)]], COL.sleep, 2);
      P.phases.forEach(p => { const x = A.X(p.t / 1000), w = Math.max(2, A.X((p.t + p.ms) / 1000) - x); ctx.fillStyle = COL[kind(p)]; ctx.fillRect(x, ly(p.mA), w, A.Y(-2) - ly(p.mA)); });
      plot.label(ctx, `sleep ${fmtI(P.sleep.mA)}`, A.X(cyc) - 6, ly(P.sleep.mA) - 6, { size: 11, align: 'right', weight: 700, color: th.text, bg: th.surface });
      const avgY = ly(P.avg); plot.line(ctx, [[A.X(0), avgY], [A.X(cyc), avgY]], '#16a34a', 2, [6, 4]);
      plot.label(ctx, `average ${fmtI(P.avg)}`, A.X(cyc * 0.5), avgY - 6, { size: 11, align: 'center', weight: 800, color: '#16a34a', bg: th.surface });
      // zoom on the burst containing the radio
      const ph = P.phases, last = ph.filter(p => p.t >= (o.batch - 1) * o.every * 1000), t0 = last[0].t, t1 = ph[ph.length - 1].t + ph[ph.length - 1].ms, span = (t1 - t0) * 1.15 + 20;
      const ymax = Math.ceil(Math.max(P.sleep.mA, ...last.map(p => p.mA)) * 1.25 / 20) * 20;
      const Z = plot.axes(ctx, { x: 540, y: 20, w: 430, h: 200 }, [0, span], [0, ymax], { xlabel: 'zoom: the active burst (ms)', ylabel: 'mA', xticks: 4, yticks: 4, xfmt: v => String(Math.round(v)), yfmt: v => String(Math.round(v)) });
      plot.line(ctx, [[Z.X(0), Z.Y(P.sleep.mA)], [Z.X(span), Z.Y(P.sleep.mA)]], COL.sleep, 2);
      last.forEach(p => { const x = Z.X(p.t - t0), w = Math.max(2, Z.X(p.t - t0 + p.ms) - x); ctx.fillStyle = VCS.rgba(COL[kind(p)], 0.8); ctx.fillRect(x, Z.Y(p.mA), w, Z.Y(0) - Z.Y(p.mA)); if (w > 46) plot.label(ctx, p.name.replace('Wi-Fi ', ''), x + w / 2, Z.Y(p.mA) - 6, { size: 10, align: 'center', weight: 700, color: COL[kind(p)] }); });
      // charge split
      const y = 292, BW = 900, order = ['radio', 'wake', 'sense', 'sleep'];
      plot.label(ctx, `Charge per cycle ${d(P.q / 3.6e6 * 1000)} µAh — where it goes:`, 70, y - 8, { size: 12, weight: 800 });
      let x = 70; order.forEach(k => { const w = (P.share[k] || 0) * BW; if (w > 0.5) { ctx.fillStyle = COL[k]; ctx.fillRect(x, y, w, 24); if (w > 70) plot.label(ctx, `${k} ${Math.round(P.share[k] * 100)}%`, x + 6, y + 16, { size: 11, color: '#fff', weight: 700 }); } x += w; });
      plot.label(ctx, `${o.capacity} mAh × 0.85 ÷ ${fmtI(P.avg)} = ${Math.round(P.hours)} h = ${life(P.hours)}`, 70, y + 52, { size: 15, weight: 800, color: '#16a34a' });
      return P;
    }
    function drawCompare(ctx) {
      const rows = W.PRESETS.map(p => ({ p, r: W.profile({ ...p, capacity: 2400 }) })), th = plot.theme();
      const A = plot.axes(ctx, { x: 330, y: 20, w: 620, h: 290 }, [0, 4], [0, rows.length], { xlabel: 'battery life (days, log)', xticks: 4, yticks: 1, xfmt: v => String(10 ** v), yfmt: () => '' });
      rows.forEach(({ p, r }, k) => { const y0 = A.Y(rows.length - k) + 8, h = A.Y(0) - A.Y(1) - 16; ctx.fillStyle = VCS.rgba(k >= 4 ? '#16a34a' : '#2563eb', 0.75); ctx.fillRect(A.X(0), y0, A.X(Math.log10(Math.max(1, r.days))) - A.X(0), h); plot.label(ctx, p.name, A.X(0) - 8, y0 + h / 2 + 4, { size: 11, align: 'right', color: th.text }); plot.label(ctx, life(r.hours), A.X(Math.log10(Math.max(1, r.days))) + 6, y0 + h / 2 + 4, { size: 12, weight: 800 }); });
      return rows;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx;
      if (fr.ph === 'cmp') {
        const rows = drawCompare(ctx);
        side.innerHTML = `<table class="data"><thead><tr><th>design</th><th>sleep</th><th>radio</th><th>batch</th><th>duty</th><th>I avg</th><th>largest share</th><th>life</th></tr></thead><tbody>${rows.map(({ p, r }) => { const top = Object.entries(r.share).sort((a, b) => b[1] - a[1])[0]; return `<tr><td>${p.name}</td><td>${W.SLEEP[p.sleep].name}</td><td>${W.RADIO[p.radio].name}</td><td>${p.batch}</td><td>${d(r.duty * 100)}%</td><td>${fmtI(r.avg)}</td><td>${top[0]} ${Math.round(top[1] * 100)}%</td><td class="hl">${life(r.hours)}</td></tr>`; }).join('')}</tbody></table>`;
        calc.textContent = `${life(rows[0].r.hours)} → ${life(rows[4].r.hours)}: a ×${Math.round(rows[4].r.hours / rows[0].r.hours)} longer life from firmware and radio choices alone`;
        head.innerHTML = '<span class="ht-pill">Compare designs</span><span class="ht-pill b">2 400 mAh · reading every 5 min</span>'; return;
      }
      const P = drawProfile(ctx, fr.o);
      side.innerHTML = `<table class="data"><thead><tr><th>phase</th><th>current</th><th>time</th><th>× count</th><th>charge (mA·ms)</th></tr></thead><tbody>${(() => { const g = {}; P.phases.forEach(p => { const k = p.name; g[k] = g[k] || { mA: p.mA, ms: p.ms, n: 0 }; g[k].n++; }); return Object.entries(g).map(([k, v]) => `<tr><td>${k}</td><td>${fmtI(v.mA)}</td><td>${d(v.ms)} ms</td><td>${v.n}</td><td>${d(v.mA * v.ms * v.n)}</td></tr>`).join(''); })()}<tr><td>${P.sleep.name}</td><td>${fmtI(P.sleep.mA)}</td><td>${d(P.sleepMs / 1000)} s</td><td>1</td><td>${d(P.sleep.mA * P.sleepMs)}</td></tr><tr><td class="hl">total over ${d(P.cycle / 1000)} s</td><td></td><td>duty ${d(P.duty * 100)}%</td><td></td><td class="hl">${d(P.q)}</td></tr></tbody></table>`;
      calc.textContent = `I_avg = ${d(P.q)} mA·ms ÷ ${P.cycle} ms = ${fmtI(P.avg)}   →   life = ${fr.o.capacity} × 0.85 ÷ ${d(P.avg)} = ${Math.round(P.hours)} h`;
      head.innerHTML = `<span class="ht-pill">${W.SLEEP[fr.o.sleep].name}</span><span class="ht-pill b">${W.RADIO[fr.o.radio].name} · batch ${fr.o.batch}</span><span class="ht-pill g">${life(P.hours)}</span>`;
    }
    const goMine = () => { const fr = build(); kit.setFrames(fr, true); kit.goTo(fr.length - 1); };
    const group = (label, obj, key) => { const row = kit.h('div', { class: 'lp-row' }); ed.appendChild(row); row.appendChild(kit.h('span', { class: 'sim-cap' }, label)); const bs = {}; Object.entries(obj).forEach(([k, v]) => { const b = kit.h('button', { class: 'btn btn-sm' + (my[key] === k ? ' on' : ''), type: 'button' }, v.name); bs[k] = b; b.addEventListener('click', () => { my[key] = k; Object.entries(bs).forEach(([j, x]) => x.classList.toggle('on', j === k)); goMine(); }); row.appendChild(b); }); };
    group('Sleep mode', W.SLEEP, 'sleep');
    group('Radio', W.RADIO, 'radio');
    kit.slider(ctrl, 'seconds between readings', 10, 3600, 10, my.every, v => { my.every = Math.round(v); goMine(); });
    kit.slider(ctrl, 'readings per transmission', 1, 48, 1, my.batch, v => { my.batch = Math.round(v); goMine(); });
    kit.slider(ctrl, 'battery (mAh)', 200, 6000, 100, my.capacity, v => { my.capacity = Math.round(v); goMine(); });
    return { frames: build(), render };
  });
})();
