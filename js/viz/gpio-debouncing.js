/* VisualCS simulation — pin registers and floating inputs, then a bouncing button fed to naive, RC + Schmitt, counter and shift-register detectors */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('gpio-debouncing', function (kit) {
    const G = VCS.gpio, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Timing diagram of the raw switch signal and each debouncer');
    const side = kit.h('div', { class: 'gt-side', style: 'overflow-x:auto' }); kit.stage.appendChild(side);
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ed = kit.h('div', { class: 'lp-panel' }); kit.below.appendChild(ed);
    const ctrl = kit.h('div', { class: 'sliders' }); kit.below.appendChild(ctrl);
    const S = { seed: 5, bounces: 5, dur: 3, P: 1, N: 5, tau: 4 };
    const ms = v => (v == null ? '—' : (Math.round(v * 10) / 10) + ' ms');
    let B, R;
    function compute() {
      B = G.bounce(S);
      R = { naive: G.naive(B), rc: G.rc(B, S.tau), counter: G.counter(B, S.P, S.N), shift: G.shift(B, S.P) };
    }
    function build() {
      compute();
      return [
        { s: 0, ph: 'pin', t: 'Configure the pin: direction, output and pull-up bits', x: 'Each row is one combination of the AVR DDR and PORT bits. An input with PORT = 0 and nothing connected floats — it reads whatever noise couples onto the wire. PORT = 1 turns on the internal pull-up, so the open button reads 1 and a press reads 0 (active-low).' },
        { s: 1, ph: 'raw', t: `The contacts bounce: ${R.naive.edges} falling edges in one press and release`, x: `Pressed at ${B.press} ms and released at ${B.release} ms; each transition chatters for up to ${S.dur} ms before settling. The lower lane zooms into the press.` },
        { s: 2, ph: 'naive', t: `Naive edge counting: ${R.naive.edges} “presses”, LED toggles ${R.naive.edges} times`, x: `An edge-triggered interrupt (or polling faster than the bounce) treats every falling edge as a press. Whether the LED ends up on or off depends on whether the count is odd (${R.naive.edges % 2 ? 'odd — it changes' : 'even — it looks like nothing happened'}).` },
        { s: 3, ph: 'rc', t: `RC + Schmitt trigger (τ = ${S.tau} ms): ${R.rc.presses} press, delay ${ms(R.rc.delay)}`, x: 'The capacitor cannot follow the fast bounces, so its voltage falls smoothly. The Schmitt trigger switches to “pressed” only below the lower threshold and back only above the upper one — the gap (hysteresis) stops wiggles near a single threshold creating extra edges.' },
        { s: 4, ph: 'counter', t: `Counter method (sample every ${S.P} ms, N = ${S.N}): ${R.counter.presses} press, delay ${ms(R.counter.delay)}`, x: 'At each sample: a high resets the counter and the state to released; a low increments the counter (up to N); reaching N sets the state to pressed. A press is accepted only after N consecutive low samples.' },
        { s: 4, ph: 'shift', t: `Shift-register method: ${R.shift.presses} press, delay ${ms(R.shift.delay)}`, x: 'Each sample is shifted into an 8-bit register. 0x00 (eight lows in a row) → pressed; 0xFF (eight highs) → released; anything else keeps the previous state.' },
        { s: 5, ph: 'all', t: 'All detectors on the same signal', x: 'One press should produce exactly one event. Compare the press count and the delay of each method; then make the bounce worse or sample more slowly and see which method breaks first.', end: true }
      ];
    }
    const X0 = 120, W = 860, X = t => X0 + t / G.T * W;
    function lane(ctx, y, h, label, st, key, color, opts = {}) {
      const th = plot.theme();
      plot.label(ctx, label, 8, y + h / 2, { size: 12, weight: 800, color });
      ctx.strokeStyle = th.grid; ctx.lineWidth = 1; ctx.strokeRect(X0, y, W, h);
      ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.beginPath();
      st.forEach((p, i) => { const v = key(p), yy = y + (v ? 4 : h - 4), x = X(p.t); if (!i) ctx.moveTo(x, yy); else { ctx.lineTo(x, y + (key(st[i - 1]) ? 4 : h - 4)); ctx.lineTo(x, yy); } });
      ctx.lineTo(X(G.T), y + (key(st[st.length - 1]) ? 4 : h - 4)); ctx.stroke();
      if (opts.count != null) plot.label(ctx, `${opts.count} press${opts.count === 1 ? '' : 'es'}`, X0 + W - 6, y + h / 2, { size: 12, weight: 800, align: 'right', bg: plot.theme().surface, color: opts.count === 1 ? '#16a34a' : '#dc2626' });
    }
    function axis(ctx, y) { for (let t = 0; t <= G.T; t += 5) { plot.label(ctx, t + ' ms', X(t), y, { size: 10, align: 'center', color: plot.theme().muted }); } }
    const rawSt = () => B.sig.map((v, i) => ({ t: i * G.DT, v }));
    function samples(ctx, y, h, st) { st.forEach(p => plot.point(ctx, X(p.t), y + (p.v ? 4 : h - 4), 'circle', p.v ? '#2563eb' : '#dc2626', 3)); }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill">${{ pin: 'Pin registers', raw: 'Raw switch', naive: 'No debounce', rc: 'Hardware debounce', counter: 'Counter', shift: 'Shift register', all: 'Compare' }[fr.ph]}</span><span class="ht-pill b">${S.bounces} bounces · ${S.dur} ms</span>`;
      if (fr.ph === 'pin') {
        const r = VCS.rng(3), fl = Array.from({ length: 200 }, (_, k) => ({ t: k * 0.2, v: r.next() < 0.5 ? 1 : 0 }));
        lane(ctx, 40, 50, 'DDR=0 PORT=0', fl, p => p.v, '#dc2626'); plot.label(ctx, 'floating: random reads, nothing touched', X0 + 8, 30, { size: 12, color: '#dc2626', weight: 700 });
        lane(ctx, 150, 50, 'DDR=0 PORT=1', rawSt(), p => p.v, '#2563eb'); plot.label(ctx, 'pull-up: idle 1, pressed 0 (bounces still there)', X0 + 8, 140, { size: 12, color: '#2563eb', weight: 700 });
        axis(ctx, 220);
        const exts = ['open', 'gnd', 'vcc'], cfg = [[0, 0], [0, 1], [1, 0], [1, 1]];
        side.innerHTML = `<table class="data"><thead><tr><th>DDR</th><th>PORT</th><th>mode</th>${exts.map(e => `<th>pin ${e === 'open' ? 'open' : e === 'gnd' ? 'to GND (pressed)' : 'to Vcc'}</th>`).join('')}</tr></thead><tbody>${cfg.map(([d, p]) => `<tr><td>${d}</td><td>${p}</td><td>${G.pin(d, p, 'open').mode}</td>${exts.map(e => { const q = G.pin(d, p, e); return `<td class="${q.bad ? 'bad' : q.read != null ? 'ok' : ''}" title="${q.note}">${q.bad && q.read == null ? '? floating' : q.bad ? 'short!' : q.read}</td>`; }).join('')}</tr>`).join('')}</tbody></table>`;
        calc.textContent = 'pinMode(2, INPUT_PULLUP)  ≡  DDRD &= ~(1<<2);  PORTD |= (1<<2);     read: (PIND >> 2) & 1';
        return;
      }
      lane(ctx, 20, 46, 'raw pin', rawSt(), p => p.v, '#475569', { count: fr.ph === 'naive' || fr.ph === 'raw' ? R.naive.edges : null });
      let y = 90;
      if (fr.ph === 'raw') {
        const t0 = B.press - 0.3, t1 = B.press + S.dur + 0.5, Xz = t => X0 + (t - t0) / (t1 - t0) * W;
        plot.label(ctx, `zoom ${Math.round(t0 * 10) / 10}–${Math.round(t1 * 10) / 10} ms`, 8, y + 60, { size: 12, weight: 800, color: '#dc2626' });
        ctx.strokeStyle = th.grid; ctx.strokeRect(X0, y + 20, W, 90); ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 2; ctx.beginPath();
        let prev = null; B.sig.forEach((v, k) => { const t = k * G.DT; if (t < t0 || t > t1) return; const yy = y + (v ? 26 : 104); if (prev == null) ctx.moveTo(Xz(t), yy); else if (prev !== yy) { ctx.lineTo(Xz(t), prev); ctx.lineTo(Xz(t), yy); } prev = yy; }); ctx.lineTo(Xz(t1), prev); ctx.stroke();
        for (let t = Math.ceil(t0); t <= t1; t++) plot.label(ctx, t + ' ms', Xz(t), y + 124, { size: 10, align: 'center', color: th.muted });
        y = 250;
      }
      const show = { naive: fr.ph === 'naive' || fr.ph === 'all', rc: fr.ph === 'rc' || fr.ph === 'all', counter: fr.ph === 'counter' || fr.ph === 'all', shift: fr.ph === 'shift' || fr.ph === 'all' };
      if (show.naive) {
        let led = 0; const st = R.naive.st.map((p, k) => { if (k && p.pressed && !R.naive.st[k - 1].pressed) led = 1 - led; return { t: p.t, led }; });
        lane(ctx, y, 40, 'LED (toggle)', st, p => p.led, '#dc2626'); y += 56;
      }
      if (show.rc) {
        const h = fr.ph === 'rc' ? 110 : 40;
        if (fr.ph === 'rc') {
          ctx.strokeStyle = th.grid; ctx.strokeRect(X0, y, W, h); const V = v => y + h - v / 5 * h;
          [[1.6, 'V_T− 1.6 V'], [2.9, 'V_T+ 2.9 V']].forEach(([v, l]) => { plot.line(ctx, [[X0, V(v)], [X0 + W, V(v)]], '#a855f7', 1, [5, 4]); plot.label(ctx, l, X0 + W + 4, V(v), { size: 10, color: '#a855f7' }); });
          ctx.strokeStyle = '#7c3aed'; ctx.lineWidth = 2; ctx.beginPath(); R.rc.st.forEach((p, k) => { if (!k) ctx.moveTo(X(p.t), V(p.v)); else ctx.lineTo(X(p.t), V(p.v)); }); ctx.stroke();
          plot.label(ctx, 'capacitor V', 8, y + h / 2, { size: 12, weight: 800, color: '#7c3aed' }); y += h + 14;
        }
        lane(ctx, y, 40, 'RC+Schmitt', R.rc.st, p => !p.pressed, '#7c3aed', { count: R.rc.presses }); y += 56;
      }
      if (show.counter) {
        if (fr.ph === 'counter') {
          samples(ctx, 20, 46, R.counter.st);
          const h = 80; ctx.strokeStyle = th.grid; ctx.strokeRect(X0, y, W, h);
          R.counter.st.forEach(p => { const bh = p.c / S.N * (h - 8); ctx.fillStyle = p.c === S.N ? '#16a34a' : '#2563eb'; ctx.fillRect(X(p.t) - 3, y + h - bh, 6, bh); });
          plot.label(ctx, `counter (0…${S.N})`, 8, y + h / 2, { size: 12, weight: 800, color: '#2563eb' }); y += h + 14;
        }
        lane(ctx, y, 40, 'counter', R.counter.st, p => !p.pressed, '#2563eb', { count: R.counter.presses }); y += 56;
      }
      if (show.shift) {
        if (fr.ph === 'shift') {
          samples(ctx, 20, 46, R.shift.st);
          const step = Math.max(1, Math.ceil(R.shift.st.length / 40));
          R.shift.st.forEach((p, k) => { if (k % step) return; plot.label(ctx, p.reg.toString(16).toUpperCase().padStart(2, '0'), X(p.t), y + 12 + (k / step % 2) * 16, { size: 10, align: 'center', mono: true, color: p.reg === 0 ? '#16a34a' : p.reg === 255 ? '#64748b' : '#ca8a04', weight: p.reg === 0 || p.reg === 255 ? 800 : 400 }); });
          plot.label(ctx, 'register', 8, y + 20, { size: 12, weight: 800, color: '#ca8a04' }); y += 48;
        }
        lane(ctx, y, 40, 'shift reg.', R.shift.st, p => !p.pressed, '#ca8a04', { count: R.shift.presses }); y += 56;
      }
      axis(ctx, Math.min(390, y + 4));
      const rows = [['No debounce', R.naive.edges, '0 ms'], [`RC + Schmitt (τ ${S.tau} ms)`, R.rc.presses, ms(R.rc.delay)], [`Counter (P ${S.P} ms, N ${S.N})`, R.counter.presses, ms(R.counter.delay)], [`Shift register (P ${S.P} ms)`, R.shift.presses, ms(R.shift.delay)]];
      side.innerHTML = `<table class="data"><thead><tr><th>method</th><th>presses seen</th><th>accepted after first edge</th></tr></thead><tbody>${rows.map(([n, c, d]) => `<tr><td>${n}</td><td class="${c === 1 ? 'ok' : 'bad'}">${c}</td><td>${d}</td></tr>`).join('')}</tbody></table>`;
      calc.textContent = `bounce ≤ ${S.dur} ms · counter needs ${S.N} × ${S.P} = ${S.N * S.P} ms of stable low · shift register needs 8 × ${S.P} = ${8 * S.P} ms · RC τ = ${S.tau} ms`;
    }
    const row = kit.h('div', { class: 'lp-row' }); ed.appendChild(row);
    const nb = kit.h('button', { class: 'btn btn-sm', type: 'button' }, '🎲 Press again (new bounce)'); nb.addEventListener('click', () => { S.seed++; kit.setFrames(build(), true); }); row.appendChild(nb);
    const sl = (label, k, a, b, st) => kit.slider(ctrl, label, a, b, st, S[k], v => { S[k] = v; kit.setFrames(build(), true); });
    sl('bounces per transition', 'bounces', 0, 10, 1); sl('bounce duration (ms)', 'dur', 0.5, 6, 0.5); sl('sample period P (ms)', 'P', 0.5, 5, 0.5); sl('counter N', 'N', 2, 15, 1); sl('RC time constant τ (ms)', 'tau', 0.2, 10, 0.2);
    return { frames: build(), render };
  });
})();
