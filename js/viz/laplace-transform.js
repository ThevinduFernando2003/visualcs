/* VisualCS simulation — Laplace transform as a weighted area, and solving y'' + ay' + by = f(t) via poles and partial fractions */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('laplace-transform', function (kit) {
    const L = VCS.lap, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = kit.h('div', {}); kit.stage.appendChild(cv);
    const C = plot.canvas(cv, 1000, 330, 'Laplace transform plots');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const panel = kit.h('div', { class: 'lp-panel' }); kit.below.appendChild(panel);
    let mode = 'ode', fid = 'sin', s = 1.5, pid = 'real', o = JSON.parse(JSON.stringify(L.presets.real.o)), note = L.presets.real.note, R = null;
    const cfmt = z => `${VCS.fmt(z.re, 3)}${Math.abs(z.im) > 1e-9 ? (z.im > 0 ? ' + ' : ' − ') + VCS.fmt(Math.abs(z.im), 3) + 'i' : ''}`;
    const odeStr = () => {
      const t = [`y″`, o.a ? `${o.a < 0 ? '− ' : '+ '}${Math.abs(o.a) === 1 ? '' : Math.abs(o.a)}y′` : '', o.b ? `${o.b < 0 ? '− ' : '+ '}${Math.abs(o.b) === 1 ? '' : Math.abs(o.b)}y` : ''].filter(Boolean).join(' ');
      return `${t} = ${L.FORCING[o.force].tex(o)},   y(0) = ${o.y0}, y′(0) = ${o.y1}`;
    };
    const FS = () => { const g = L.FORCING[o.force].F(o); return o.force === 'none' ? '0' : `${L.pstr(g.n)}/(${L.pstr(g.d)})`; };

    function buildODE() {
      R = L.solveODE(o);
      const nz = R.terms.filter(t => Math.hypot(t.c.re, t.c.im) > 1e-9);
      const pf = nz.map(t => `${Math.abs(t.c.im) > 1e-9 ? '(' + cfmt(t.c) + ')' : VCS.fmt(t.c.re, 4)} / (s − (${cfmt(t.r)}))${t.k > 1 ? '^' + t.k : ''}`).join('\n');
      const pl = R.poles.map(p => `${cfmt(p.r)}${p.m > 1 ? ` (×${p.m})` : ''}`).join(',  ');
      const kind = R.disc > 0 ? 'two real roots — overdamped' : R.disc === 0 ? 'a repeated real root — critically damped' : 'complex roots — oscillating';
      const maxRe = Math.max(...R.poles.map(p => p.r.re));
      return [
        { s: 0, ph: 0, t: 'The initial-value problem', x: `${note} We want y(t) for t ≥ 0. Instead of guessing a solution, transform the whole equation.` },
        { s: 0, ph: 1, t: 'Transform every term', x: `Using L{y″} = s²Y − s·y(0) − y′(0) and L{y′} = sY − y(0), the initial conditions enter immediately. The forcing transforms to ${FS()}.` },
        { s: 1, ph: 2, t: 'Solve for Y(s) — pure algebra', x: `Collect the Y terms: (s² + ${o.a}s + ${o.b})·Y = ${L.pstr([o.a * o.y0 + o.y1, o.y0])} + F(s). Dividing gives Y(s) = N(s)/D(s), a ratio of polynomials.` },
        { s: 2, ph: 3, t: `Poles: ${pl}`, x: `The characteristic polynomial s² + ${o.a}s + ${o.b} has ${kind} (discriminant ${VCS.fmt(R.disc, 3)}). Purple × = system poles, amber × = poles from the forcing. ${maxRe > 1e-9 ? 'A pole in the right half-plane means growth.' : maxRe > -1e-9 ? 'Poles on the imaginary axis mean the response does not decay.' : 'All poles are in the left half-plane, so transients decay.'}` },
        { s: 3, ph: 4, t: 'Partial fractions', x: `Each pole r of multiplicity m contributes c/(s − r), …, c/(s − r)^m. Coefficients are residues (cover-up for simple poles, derivatives for repeated ones). Complex poles come in conjugate pairs with conjugate coefficients.` },
        { s: 4, ph: 5, t: 'Invert term by term', x: `c/(s − r)ᵏ → c·t^(k−1)e^(rt)/(k − 1)!; a conjugate pair α ± iβ combines into e^(αt)(A cos βt + B sin βt). Result: <b>y(t) = ${R.inv.str}</b>.` },
        { s: 5, ph: 6, t: 'Check against a numerical solver', x: `The dots are an independent RK4 integration of the original ODE (step 0.01). Largest relative gap: ${R.err.toExponential(1)} — the transform solution is exact. y(0) = ${VCS.fmt(R.inv.f(0), 4)} as required.`, end: true }
      ];
    }
    function buildArea() {
      const T = L.TABLE[fid];
      return [
        { s: 0, ph: 0, t: `f(t) = ${T.name}`, x: `The Laplace transform weighs f(t) by the decaying kernel e^(−st) and adds up the area from 0 to ∞.` },
        { s: 0, ph: 1, t: `Weighted signal e^(−${VCS.fmt(s, 2)}t)·f(t)`, x: `Green dashed: the kernel e^(−st). Blue: the product. Its signed area (positive above, negative below the axis) is F(${VCS.fmt(s, 2)}). Drag s: larger s darkens the "glass" and shrinks the area.` },
        { s: 5, ph: 2, t: `F(s) = ${T.Fs}`, x: `Repeating for every s traces the curve F(s) on the right. The area computed numerically (Simpson’s rule) matches the table entry ${T.Fs}${T.s0 ? `, which exists only for s > ${T.s0}` : ''}.`, end: true }
      ];
    }
    const build = () => (mode === 'ode' ? buildODE() : buildArea());

    function renderArea(f) {
      const th = plot.theme(), T = L.TABLE[fid], ctx = C.ctx, tmax = 8, N = 400;
      const ts = Array.from({ length: N + 1 }, (_, k) => tmax * k / N);
      const fv = ts.map(T.f), gv = ts.map((t, k) => Math.exp(-s * t) * fv[k]);
      const clip = v => Math.max(-3, Math.min(3, v));
      const all = fv.map(clip).concat(gv);
      const ylo = Math.min(0, ...all), yhi = Math.max(1, ...all) * 1.1;
      const A = plot.axes(ctx, { x: 55, y: 18, w: 430, h: 270 }, [0, tmax], [Math.floor(ylo), Math.ceil(yhi)], { xlabel: 't', ylabel: 'value', xticks: 8, yticks: Math.ceil(yhi) - Math.floor(ylo) });
      plot.line(ctx, ts.map((t, k) => [A.X(t), A.Y(clip(fv[k]))]), th.faint, 2, [5, 4]);
      plot.label(ctx, `f(t) = ${T.name}`, A.X(0.2), 26, { color: th.text, size: 12, weight: 700, bg: 'rgba(255,255,255,.85)' });
      if (f.ph >= 1) {
        plot.line(ctx, ts.map(t => [A.X(t), A.Y(Math.exp(-s * t))]), '#16a34a', 1.6, [7, 4]);
        ctx.save(); ctx.fillStyle = 'rgba(37,99,235,.28)'; ctx.beginPath(); ctx.moveTo(A.X(0), A.Y(0));
        ts.forEach((t, k) => ctx.lineTo(A.X(t), A.Y(gv[k]))); ctx.lineTo(A.X(tmax), A.Y(0)); ctx.closePath(); ctx.fill(); ctx.restore();
        plot.line(ctx, ts.map((t, k) => [A.X(t), A.Y(gv[k])]), th.tp, 2.6);
      }
      // Right: F(s)
      const s1 = 5, s0 = T.s0 + 0.2, M = 200, ss = Array.from({ length: M + 1 }, (_, k) => s0 + (s1 - s0) * k / M), Fv = ss.map(T.F);
      const fhi = Math.max(...Fv), flo = Math.min(0, ...Fv);
      const B = plot.axes(ctx, { x: 560, y: 18, w: 400, h: 270 }, [0, s1], [flo, fhi * 1.1], { xlabel: 's', ylabel: 'F(s)', xticks: 5, yticks: 4 });
      if (T.s0) { plot.line(ctx, [[B.X(T.s0), B.Y(flo)], [B.X(T.s0), B.Y(fhi * 1.1)]], '#dc2626', 1.2, [3, 3]); plot.label(ctx, `s = ${T.s0}`, B.X(T.s0) + 4, B.Y(fhi), { color: '#dc2626', size: 11 }); }
      const num = L.numericLT(T.f, s, T.s0), exact = T.F(s);
      if (f.ph >= 2) plot.line(ctx, ss.map((x, k) => [B.X(x), B.Y(Fv[k])]), '#7c3aed', 2.6);
      if (f.ph >= 1) { plot.point(ctx, B.X(s), B.Y(Math.min(num, fhi * 1.1)), 'circle', th.tp, 6); plot.label(ctx, `area = ${VCS.fmt(num, 4)}`, B.X(s) + 10, B.Y(Math.min(num, fhi * 1.1)) - 8, { color: th.text, size: 12, weight: 700, bg: 'rgba(255,255,255,.85)' }); }
      head.innerHTML = `<span class="ht-pill">f(t) = ${T.name}</span><span class="ht-pill">s = ${VCS.fmt(s, 2)}</span>${f.ph >= 1 ? `<span class="ht-pill b">numeric area ${VCS.fmt(num, 5)}</span>` : ''}${f.ph >= 2 ? `<span class="ht-pill g">${T.Fs} = ${VCS.fmt(exact, 5)}</span>` : ''}`;
      calc.textContent = f.ph === 0 ? `F(s) = ∫₀^∞ e^(−st)·f(t) dt` : `F(${VCS.fmt(s, 2)}) = ∫₀^∞ e^(−${VCS.fmt(s, 2)}t)·${T.name} dt ≈ ${VCS.fmt(num, 6)}\ntable: ${T.Fs} at s = ${VCS.fmt(s, 2)} → ${VCS.fmt(exact, 6)}   (difference ${Math.abs(num - exact).toExponential(1)})`;
    }

    function renderODE(f) {
      const th = plot.theme(), ctx = C.ctx;
      // Left: s-plane
      const ext = Math.max(2, ...R.poles.map(p => Math.max(Math.abs(p.r.re), Math.abs(p.r.im)))) + 1, ex = Math.ceil(ext);
      const A = plot.axes(ctx, { x: 55, y: 18, w: 380, h: 270 }, [-ex, ex], [-ex, ex], { xlabel: 'Re(s)', ylabel: 'Im(s)', xticks: 2 * ex, yticks: 2 * ex > 8 ? ex : 2 * ex });
      ctx.save(); ctx.fillStyle = 'rgba(220,38,38,.07)'; ctx.fillRect(A.X(0), A.Y(ex), A.X(ex) - A.X(0), A.Y(-ex) - A.Y(ex)); ctx.restore();
      plot.line(ctx, [[A.X(0), A.Y(-ex)], [A.X(0), A.Y(ex)]], th.axis, 1.2); plot.line(ctx, [[A.X(-ex), A.Y(0)], [A.X(ex), A.Y(0)]], th.axis, 1.2);
      plot.label(ctx, 'growth', A.X(ex) - 4, A.Y(ex) + 14, { color: '#dc2626', align: 'right', size: 11 }); plot.label(ctx, 'decay', A.X(-ex) + 4, A.Y(ex) + 14, { color: '#16a34a', size: 11 });
      if (f.ph >= 3) {
        const forced = L.FORCING[o.force].F(o).roots;
        R.poles.forEach(p => {
          const isF = forced.some(r => Math.hypot(r.re - p.r.re, r.im - p.r.im) < 1e-7), isS = p.m > forced.filter(r => Math.hypot(r.re - p.r.re, r.im - p.r.im) < 1e-7).length;
          const col = isS ? '#7c3aed' : '#d97706', x = A.X(p.r.re), y = A.Y(p.r.im), d = 7;
          ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - d, y - d); ctx.lineTo(x + d, y + d); ctx.moveTo(x + d, y - d); ctx.lineTo(x - d, y + d); ctx.stroke(); ctx.restore();
          if (isS && isF) { ctx.save(); ctx.strokeStyle = '#d97706'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 11, 0, 2 * Math.PI); ctx.stroke(); ctx.restore(); }
          plot.label(ctx, `${cfmt(p.r)}${p.m > 1 ? ' ×' + p.m : ''}`, x + 10, y - 10, { color: col, size: 11, weight: 700, bg: 'rgba(255,255,255,.85)' });
        });
      }
      // Right: y(t)
      const maxRe = Math.max(...R.poles.map(p => p.r.re)), tmax = maxRe > 0.05 ? Math.max(1, Math.min(10, Math.round(4 / maxRe))) : 10;
      const N = 400, ts = Array.from({ length: N + 1 }, (_, k) => tmax * k / N), ys = ts.map(R.inv.f);
      const rk = R.rk.filter(([t]) => t <= tmax + 1e-9);
      const rlo = Math.min(0, ...ys), rhi = Math.max(0.5, ...ys), mag = Math.pow(10, Math.floor(Math.log10((rhi - rlo) / 4))), stp = [1, 2, 2.5, 5, 10].map(m => m * mag).find(v => (rhi - rlo) / v <= 5);
      const lo = Math.floor(rlo / stp) * stp, hi = Math.ceil(rhi / stp) * stp, pad = 0, nt = Math.round((hi - lo) / stp);
      const B = plot.axes(ctx, { x: 520, y: 18, w: 440, h: 270 }, [0, tmax], [lo - pad, hi + pad], { xlabel: 't', ylabel: 'y(t)', xticks: tmax <= 10 ? tmax : 5, yticks: nt, fmt: v => VCS.fmt(v, stp >= 1 ? 0 : stp >= 0.1 ? 1 : 2) });
      if (f.ph >= 5) plot.line(ctx, ts.map((t, k) => [B.X(t), B.Y(ys[k])]), th.tp, 2.6);
      if (f.ph >= 6) rk.forEach(([t, y]) => plot.point(ctx, B.X(t), B.Y(y), 'circle', '#d97706', 4, { hollow: true, lw: 2 }));
      if (f.ph < 5) plot.label(ctx, 'y(t) appears after inversion', B.X(tmax / 2), B.Y((lo + hi) / 2), { color: th.faint, align: 'center', size: 13 });
      head.innerHTML = `<span class="ht-pill">${odeStr()}</span>${f.ph >= 3 ? `<span class="ht-pill ${maxRe > 1e-9 ? 'r' : maxRe > -1e-9 ? '' : 'g'}">${maxRe > 1e-9 ? 'unstable' : maxRe > -1e-9 ? 'marginal (no decay)' : 'stable'}</span>` : ''}${f.ph >= 6 ? `<span class="ht-pill g">RK4 gap ${R.err.toExponential(1)}</span>` : ''}`;
      const lines = [odeStr()];
      if (f.ph >= 1) {
        const sub = (c, x) => (!c ? '' : ` ${c > 0 ? '−' : '+'} ${Math.abs(c) === 1 && x ? '' : Math.abs(c)}${x}`), add = (c, x) => (!c ? '' : ` ${c > 0 ? '+' : '−'} ${Math.abs(c) === 1 ? '' : Math.abs(c)}${x}`);
        lines.push(`[s²Y${sub(o.y0, 's')}${sub(o.y1, '')}]${add(o.a, `[sY${sub(o.y0, '')}]`)}${add(o.b, 'Y')} = ${FS()}`);
      }
      if (f.ph >= 2) lines.push(`Y(s) = (${L.pstr(R.N)}) / (${L.pstr(R.D)})`);
      if (f.ph >= 3) lines.push(`poles: ${R.poles.map(p => cfmt(p.r) + (p.m > 1 ? ' (×' + p.m + ')' : '')).join(',  ')}`);
      if (f.ph >= 4) lines.push('Y(s) = ' + R.terms.filter(t => Math.hypot(t.c.re, t.c.im) > 1e-9).map(t => `${Math.abs(t.c.im) > 1e-9 ? '(' + cfmt(t.c) + ')' : VCS.fmt(t.c.re, 4)}/(s − (${cfmt(t.r)}))${t.k > 1 ? '^' + t.k : ''}`).join('  +  '));
      if (f.ph >= 5) lines.push(`y(t) = ${R.inv.str}`);
      calc.textContent = lines.join('\n');
    }
    function render(i, f) { C.clear(); if (mode === 'ode') renderODE(f); else renderArea(f); }

    function drawPanel() {
      panel.innerHTML = '';
      if (mode === 'area') {
        const row = kit.h('div', { class: 'lp-row' }); panel.appendChild(row);
        row.appendChild(kit.h('span', { class: 'sim-cap' }, 'Function'));
        Object.entries(L.TABLE).forEach(([k, T]) => {
          const b = kit.h('button', { class: 'btn btn-sm' + (k === fid ? ' on' : ''), type: 'button' }, T.name);
          b.addEventListener('click', () => { fid = k; s = Math.max(s, T.s0 + 0.3); drawPanel(); kit.setFrames(build(), true); });
          row.appendChild(b);
        });
        const sl = kit.h('div', { class: 'sliders' }); panel.appendChild(sl);
        const T = L.TABLE[fid];
        kit.slider(sl, 's (kernel strength)', +(T.s0 + 0.1).toFixed(2), 5, 0.05, +s.toFixed(2), v => { s = v; kit.setFrames(build(), true); });
        return;
      }
      const F = L.FORCING;
      panel.innerHTML = `<div class="ht-fields"><label>a (y′ coeff)<input data-k="a" type="number" step="any" value="${o.a}"></label><label>b (y coeff)<input data-k="b" type="number" step="any" value="${o.b}"></label><label>y(0)<input data-k="y0" type="number" step="any" value="${o.y0}"></label><label>y′(0)<input data-k="y1" type="number" step="any" value="${o.y1}"></label><label>forcing<select data-k="force" class="ht-sel">${Object.entries(F).map(([k, v]) => `<option value="${k}" ${k === o.force ? 'selected' : ''}>${v.name}</option>`).join('')}</select></label><label>K<input data-k="K" type="number" step="any" value="${o.K}"></label><label>c (exp rate)<input data-k="c" type="number" step="any" value="${o.c}"></label><label>ω<input data-k="w" type="number" step="any" value="${o.w}"></label><button class="btn btn-sm btn-primary" type="button">Solve</button></div><div class="asm-err" role="status"></div>`;
      const err = panel.querySelector('.asm-err');
      panel.querySelector('button').addEventListener('click', () => {
        const n = { force: panel.querySelector('select').value };
        for (const inp of panel.querySelectorAll('input')) { const x = parseFloat(inp.value); if (!isFinite(x) || Math.abs(x) > 50) { err.textContent = `⚠ ${inp.dataset.k} must be a number between −50 and 50`; return; } n[inp.dataset.k] = x; }
        if ((n.force === 'sin' || n.force === 'cos') && n.w <= 0) { err.textContent = '⚠ ω must be positive'; return; }
        o = n; note = 'Your equation.'; err.textContent = '✔ solved'; Object.values(pb).forEach(b => b.classList.remove('on'));
        kit.setFrames(build(), false);
      });
    }
    kit.caption('Mode');
    const mb = {};
    const setMode = m => { mode = m; Object.entries(mb).forEach(([k, b]) => b.classList.toggle('on', k === m)); Object.values(pb).forEach(b => { b.style.display = m === 'ode' ? '' : 'none'; }); presetCap.style.display = m === 'ode' ? '' : 'none'; drawPanel(); kit.setFrames(build(), false); };
    mb.area = kit.button('Transform as area', () => setMode('area'));
    mb.ode = kit.button('Solve an ODE', () => setMode('ode'));
    mb.ode.classList.add('on');
    const presetCap = kit.caption('Equation');
    const pb = {};
    Object.entries(L.presets).forEach(([id, p]) => { pb[id] = kit.button(p.name, () => { pid = id; o = JSON.parse(JSON.stringify(p.o)); note = p.note; Object.values(pb).forEach(b => b.classList.toggle('on', b === pb[id])); drawPanel(); kit.setFrames(build(), false); }); });
    pb.real.classList.add('on');
    drawPanel();
    return { frames: build(), render };
  });
})();
