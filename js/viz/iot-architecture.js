/* VisualCS simulation — place filter / feature / detect stages on device, gateway or cloud and see bandwidth, latency, battery life and offline behaviour */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('iot-architecture', function (kit) {
    const A = VCS.iotarch, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 330, 'Device, gateway and cloud tiers with the processing stages each runs and the data rate on each link');
    const side = kit.h('div', { class: 'gt-side', style: 'overflow-x:auto' }); kit.stage.appendChild(side);
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ed = kit.h('div', { class: 'lp-panel' }); kit.below.appendChild(ed);
    const ctrl = kit.h('div', { class: 'sliders' }); kit.below.appendChild(ctrl);
    let link = 'lora', n = 20;
    const d = v => (v === Infinity ? '∞' : v >= 100 ? String(Math.round(v)) : v >= 1 ? String(Math.round(v * 10) / 10) : String(+v.toPrecision(2)));
    const bps = v => (v >= 1e6 ? d(v / 1e6) + ' MB/s' : v >= 1000 ? d(v / 1000) + ' kB/s' : d(v) + ' B/s');
    const PL = [[0, 0, 4, 'Everything raw to the cloud', 'The device only samples and transmits. The cloud filters, extracts features and decides.'], [1, 1, 1, 'Filter and decimate on the device', 'A low-pass filter and ×4 decimation run on the MCU: 2 000 → 500 B/s.'], [2, 2, 1, 'Extract features on the device', 'An FFT summary every second: 64 B/s. Radio energy falls; CPU energy rises.'], [3, 3, 5, 'Decide on the device', 'The MCU runs the detector and sends only alerts and heartbeats. The alarm works even if the internet is down.'], [2, 3, 3, 'Device extracts features, gateway decides', 'The fog gateway sees all pumps on the site and can compare them before deciding.']];
    function build() {
      const o = { link, n }, fr = [{ s: 0, ph: 'anat', t: 'Anatomy of a Thing', x: `Each pump node: an accelerometer sampled at 1 kHz × 2 bytes = ${A.RAW} B/s, a microcontroller, a ${A.LINKS[link].name} radio and two AA cells (≈ ${A.BATTERY_J / 1000} kJ).` }];
      PL.forEach(([e, f, s, t, x]) => { const p = A.plan({ ...o, e, f }); fr.push({ s, ph: 'plan', e, f, t: `${t}: ${p.sat ? 'link over capacity!' : d(p.days) + ' days of battery'}`, x: x + (p.sat ? ` The ${A.LINKS[link].name} link carries ${bps(A.LINKS[link].cap)} but needs ${bps(p.up)} — the data cannot get through.` : ` Decision latency ≈ ${d(p.lat)} ms${p.offline ? ', works offline' : ', needs the cloud'}.`) }); });
      const b = A.best(o, 200);
      fr.push({ s: 5, ph: 'table', t: b ? `Best for ${A.LINKS[link].name}: ${b.name} (${d(b.days)} days)` : 'No placement meets the constraints', x: 'Every split of the three stages between device, gateway and cloud. “Best” = fits the links, decides within 200 ms, then longest battery life.', end: true });
      return fr;
    }
    const COL = { edge: '#16a34a', fog: '#7c3aed', cloud: '#0284c7' };
    function tier(ctx, x, y, w, h, title, sub, color, chips) {
      const th = plot.theme();
      ctx.fillStyle = VCS.rgba(color, 0.08); ctx.strokeStyle = color; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill(); ctx.stroke();
      plot.label(ctx, title, x + w / 2, y + 20, { size: 15, weight: 800, align: 'center', color });
      plot.label(ctx, sub, x + w / 2, y + 38, { size: 11, align: 'center', color: th.muted });
      chips.forEach((c, i) => { const cy = y + 58 + i * 34; ctx.fillStyle = c.on ? color : 'transparent'; ctx.strokeStyle = c.on ? color : th.grid; ctx.setLineDash(c.on ? [] : [4, 4]); ctx.beginPath(); ctx.roundRect(x + 14, cy, w - 28, 26, 7); ctx.fill(); ctx.stroke(); ctx.setLineDash([]); plot.label(ctx, c.name, x + w / 2, cy + 14, { size: 12, align: 'center', weight: c.on ? 800 : 400, color: c.on ? '#fff' : th.muted }); });
    }
    function arrow(ctx, x1, x2, y, text, sub, bad) {
      const col = bad ? '#dc2626' : '#475569';
      plot.line(ctx, [[x1, y], [x2 - 8, y]], col, 3); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x2, y); ctx.lineTo(x2 - 12, y - 7); ctx.lineTo(x2 - 12, y + 7); ctx.fill();
      plot.label(ctx, text, (x1 + x2) / 2, y - 14, { size: 12, weight: 800, align: 'center', color: col });
      plot.label(ctx, sub, (x1 + x2) / 2, y + 16, { size: 11, align: 'center', color: col });
    }
    function drawAnat(ctx) {
      const B = [['Sensor', 'accelerometer', 60, 40, '#16a34a'], ['Interfaces', 'ADC, SPI, I²C', 60, 130, '#ca8a04'], ['Actuator', 'alarm LED / relay', 60, 220, '#ea580c'], ['Microcontroller', 'CPU · flash · SRAM · timers', 340, 110, '#2563eb'], ['Radio', A.LINKS[link].name, 660, 60, '#7c3aed'], ['Power', 'battery, sleep modes', 660, 180, '#64748b']];
      B.forEach(([t, s, x, y, c]) => { ctx.fillStyle = VCS.rgba(c, 0.12); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(x, y, t === 'Microcontroller' ? 240 : 200, 64, 10); ctx.fill(); ctx.stroke(); plot.label(ctx, t, x + (t === 'Microcontroller' ? 120 : 100), y + 24, { size: 14, weight: 800, align: 'center', color: c }); plot.label(ctx, s, x + (t === 'Microcontroller' ? 120 : 100), y + 45, { size: 11, align: 'center' }); });
      [[260, 72, 340, 130], [260, 162, 340, 142], [340, 160, 260, 252], [580, 130, 660, 92], [660, 212, 580, 160]].forEach(([a, b, c2, e]) => plot.line(ctx, [[a, b], [c2, e]], '#94a3b8', 2));
      plot.label(ctx, `${A.RAW} B/s of raw samples`, 450, 210, { size: 13, weight: 800, align: 'center', color: '#dc2626' });
      plot.label(ctx, '→ internet via gateway', 880, 92, { size: 12, color: '#7c3aed' });
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, L = A.LINKS[link];
      if (fr.ph === 'anat') { drawAnat(ctx); side.innerHTML = ''; calc.textContent = `raw = 1 000 samples/s × 2 B = ${A.RAW} B/s per device; ${n} devices = ${bps(A.RAW * n)}`; head.innerHTML = `<span class="ht-pill">Thing</span><span class="ht-pill b">${L.name}</span>`; return; }
      if (fr.ph === 'table') {
        const rows = A.all({ link, n }), b = A.best({ link, n }, 200);
        ctx.font = '13px sans-serif';
        const W = 860, x0 = 70, sx = v => x0 + Math.min(1, v / Math.max(...rows.map(r => r.days))) * W;
        rows.forEach((r, k) => { const y = 14 + k * 31; ctx.fillStyle = r.sat ? 'rgba(220,38,38,.25)' : r === b ? '#16a34a' : VCS.rgba('#0284c7', 0.55); ctx.fillRect(x0, y, sx(r.days) - x0, 22); plot.label(ctx, `${r.e}/${r.f}`, x0 - 8, y + 11, { size: 11, align: 'right', mono: true }); plot.label(ctx, `${r.name} — ${r.sat ? 'link saturated' : d(r.days) + ' d, ' + d(r.lat) + ' ms'}`, x0 + 8, y + 11, { size: 12, weight: r === b ? 800 : 400, color: r === b ? '#fff' : plot.theme().text }); });
        side.innerHTML = `<table class="data"><thead><tr><th>placement (device / gateway)</th><th>uplink</th><th>util</th><th>backhaul</th><th>latency</th><th>battery</th><th>offline</th><th>cloud/day</th></tr></thead><tbody>${rows.map(r => `<tr><td class="${r === b ? 'hl' : ''}">${r.name}</td><td>${bps(r.up)}</td><td class="${r.util > 1 ? 'bad' : ''}">${d(r.util * 100)}%</td><td>${bps(r.back)}</td><td>${d(r.lat)} ms</td><td>${d(r.days)} d</td><td class="${r.offline ? 'ok' : 'bad'}">${r.offline ? 'yes' : 'no'}</td><td>${d(r.cloudGB * 1000)} MB</td></tr>`).join('')}</tbody></table>`;
        calc.textContent = b ? `best: ${b.name} — ${d(b.days)} days, ${d(b.lat)} ms, ${b.offline ? 'works offline' : 'needs the cloud'}` : 'no feasible placement';
        head.innerHTML = `<span class="ht-pill">Compare placements</span><span class="ht-pill b">${L.name} · ${n} devices</span>`; return;
      }
      const p = A.plan({ link, n, e: fr.e, f: fr.f });
      const chips = t => A.STAGES.map((s, k) => ({ name: s.name, on: p.where[k] === t }));
      tier(ctx, 20, 20, 250, 190, `Device ×${n}`, 'MCU, battery', COL.edge, chips('edge'));
      tier(ctx, 375, 20, 250, 190, 'Fog gateway', 'mains, site-wide', COL.fog, chips('fog'));
      tier(ctx, 730, 20, 250, 190, 'Cloud', 'data centre', COL.cloud, chips('cloud'));
      arrow(ctx, 272, 373, 110, bps(p.up) + ' each', `${d(p.util * 100)}% of ${bps(L.cap)}`, p.util > 1);
      arrow(ctx, 627, 728, 110, bps(p.back), `${d(p.butil * 100)}% backhaul`, p.butil > 1);
      // budget bar
      const y = 240, W = 940, tot = p.mJs, seg = [['CPU', p.cpu, '#2563eb'], ['radio bytes', p.radio, '#7c3aed'], ['radio keep-alive', p.base, '#94a3b8']];
      plot.label(ctx, `Device power ${d(tot)} mJ/s → ${d(p.Jday)} J/day → ${d(p.days)} days on ${A.BATTERY_J / 1000} kJ`, 20, y, { size: 13, weight: 800 });
      let x = 20; seg.forEach(([nm, v, c]) => { const w = tot ? v / tot * W : 0; if (w > 0.5) { ctx.fillStyle = c; ctx.fillRect(x, y + 14, w, 26); if (w > 90) plot.label(ctx, `${nm} ${d(v)}`, x + 6, y + 27, { size: 11, color: '#fff', weight: 700 }); } x += w; });
      plot.label(ctx, p.sat ? 'Decision never arrives — data cannot cross the saturated link' : `Decision at ${p.where[2] === 'edge' ? 'device' : p.where[2] === 'fog' ? 'gateway' : 'cloud'}: ≈ ${d(p.lat)} ms after the window · ${p.offline ? 'works offline ✔' : 'needs internet ✘'}`, 20, y + 64, { size: 13, weight: 700, color: p.sat ? '#dc2626' : p.offline ? '#16a34a' : '#b45309' });
      side.innerHTML = `<table class="data"><thead><tr><th>stage</th><th>runs on</th><th>output</th><th>device CPU</th></tr></thead><tbody><tr><td>Sample</td><td>device</td><td>${bps(A.RAW)}</td><td>—</td></tr>${A.STAGES.map((s, k) => `<tr><td>${s.name}</td><td class="${p.where[k] === 'edge' ? 'hl' : ''}">${p.where[k] === 'edge' ? 'device' : p.where[k] === 'fog' ? 'gateway' : 'cloud'}</td><td>${bps(s.out)}</td><td>${p.where[k] === 'edge' ? s.cpu + ' mJ/s' : '—'}</td></tr>`).join('')}</tbody></table>`;
      calc.textContent = `uplink ${bps(p.up)} × ${L.uj} µJ/B = ${d(p.radio)} mJ/s radio + ${d(p.cpu)} mJ/s CPU + ${L.base} mJ/s keep-alive = ${d(p.mJs)} mJ/s;  cloud ingest ${d(p.cloudGB * 1000)} MB/day`;
      head.innerHTML = `<span class="ht-pill">${p.name}</span><span class="ht-pill b">${L.name}</span><span class="ht-pill ${p.sat ? 'r' : 'g'}">${p.sat ? 'saturated' : d(p.days) + ' days'}</span>`;
    }
    const row = kit.h('div', { class: 'lp-row' }); ed.appendChild(row);
    row.appendChild(kit.h('span', { class: 'sim-cap' }, 'Device radio'));
    const lb = {};
    Object.entries(A.LINKS).forEach(([k, L]) => { const b = kit.h('button', { class: 'btn btn-sm' + (k === link ? ' on' : ''), type: 'button' }, `${L.name}`); lb[k] = b; b.addEventListener('click', () => { link = k; Object.entries(lb).forEach(([j, x]) => x.classList.toggle('on', j === k)); kit.setFrames(build(), true); }); row.appendChild(b); });
    kit.slider(ctrl, 'devices on the gateway', 1, 200, 1, n, v => { n = Math.round(v); kit.setFrames(build(), true); });
    return { frames: build(), render };
  });
})();
