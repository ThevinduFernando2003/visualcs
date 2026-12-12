/* VisualCS simulation — null distribution with critical region, observed statistic, p-value area, decision, and power */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('hypothesis-testing', function (kit) {
    const H = VCS.ht, D = VCS.dist, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = kit.h('div', {}); kit.stage.appendChild(cv);
    const C = plot.canvas(cv, 1000, 330, 'Sampling distribution of the test statistic under the null hypothesis');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const form = kit.h('div', { class: 'ht-form' }); kit.below.appendChild(form);
    const ctrl = kit.h('div', { class: 'sliders' }); kit.below.appendChild(ctrl);
    let pid = 'cafe', test, tail, alpha, vals, note, R, mu1;
    const OP = { two: '≠', right: '>', left: '<' };
    function load(id) { const p = H.presets[id]; pid = id; test = p.test; tail = p.tail; alpha = p.alpha; vals = JSON.parse(JSON.stringify(p.v)); note = p.note; mu1 = vals.xbar != null ? vals.xbar : 0; }
    load('cafe');
    function build() {
      R = H.analyse(test, tail, alpha, vals);
      const h1 = R.h0.replace('=', OP[tail]), h0 = tail === 'two' ? R.h0 : R.h0.replace('=', tail === 'right' ? '≤' : '≥');
      const fmt = x => VCS.fmt(x, 4), cr = R.crit.filter(c => c != null).map(c => VCS.fmt(c, 3));
      const fr = [
        { s: 0, t: `H₀: ${h0}   vs   H₁: ${h1}`, x: `${note || 'Your data.'} ${H.T[test].name}, ${tail === 'two' ? 'two-tailed' : (tail === 'right' ? 'right' : 'left') + '-tailed'}, α = ${alpha}. The curve is the distribution of the statistic if H₀ were exactly true.`, ph: 0 },
        { s: 2, t: `${R.sym} = ${VCS.fmt(R.stat, 3)}`, x: `${R.steps.map(s => `<b>${s[0]}:</b> ${s[1]}`).join('<br>')}`, ph: 1 },
        { s: 3, t: `Critical value${cr.length > 1 ? 's' : ''}: ${cr.join(' and ')}`, x: `The red region has total probability α = ${alpha}${tail === 'two' ? ` (${alpha / 2} in each tail)` : ''}. If H₀ is true, the statistic lands there only ${alpha * 100}% of the time — that is the Type I error rate.`, ph: 2 },
        { s: 4, t: `p-value = ${fmt(R.p)}`, x: `The blue area is the probability, under H₀, of a statistic at least as extreme as ${VCS.fmt(R.stat, 3)}${tail === 'two' ? ' in either direction' : ''}: p = ${fmt(R.p)}.`, ph: 3 },
        { s: 5, t: R.reject ? `Reject H₀ (p ≤ ${alpha})` : `Fail to reject H₀ (p > ${alpha})`, x: R.reject ? `The statistic is in the critical region and p = ${fmt(R.p)} ≤ α. There is significant evidence at the ${alpha * 100}% level that ${h1}.` : `The statistic is outside the critical region and p = ${fmt(R.p)} > α. There is not enough evidence at the ${alpha * 100}% level to conclude that ${h1} — which is not the same as proving ${R.h0}.`, ph: 4, end: test !== 'z1' }
      ];
      if (test === 'z1') {
        const pw = H.power(vals, tail, alpha, mu1);
        fr.push({ s: 5, t: `Power at μ = ${VCS.fmt(mu1, 2)}: ${VCS.fmt(1 - pw.beta, 3)}`, x: `Suppose the true mean is ${VCS.fmt(mu1, 2)} (slider below). Then the statistic follows the dashed curve, shifted by ${VCS.fmt(pw.shift, 2)} standard errors. The green area is β = ${VCS.fmt(pw.beta, 4)}, the chance of <i>failing</i> to reject; power = 1 − β = <b>${VCS.fmt(1 - pw.beta, 4)}</b>. Larger n or a bigger true difference raises the power.`, ph: 5, pw, end: true });
      }
      return fr;
    }
    function range() {
      const d = R.dist, inv = H.invOf(d);
      if (d.k === 'norm' || d.k === 't') { const m = Math.ceil(Math.max(4, Math.min(9, Math.abs(R.stat) + 0.8))); return [-m, m]; }
      return [0, Math.max(inv(0.997), R.stat * 1.15, (R.crit[1] || 0) * 1.1)];
    }
    function render(i, f) {
      const th = plot.theme(), pdf = H.pdfOf(R.dist), [x0, x1] = range();
      const N = 400, xs = Array.from({ length: N + 1 }, (_, k) => x0 + (x1 - x0) * k / N);
      let ys = xs.map(pdf); let yMax = Math.max(...ys.filter(Number.isFinite));
      let alt = null;
      if (f.ph === 5) { alt = xs.map(x => D.norm.pdf(x - f.pw.shift)); }
      yMax = Math.min(yMax, 2.5) * 1.12;
      C.clear();
      const ax = plot.axes(C.ctx, { x: 55, y: 18, w: 900, h: 270 }, [x0, x1], [0, yMax], { xlabel: `${R.sym} statistic${R.dist.k === 't' ? ` (t, df = ${VCS.fmt(R.dist.df, 2)})` : R.dist.k === 'chi2' ? ` (χ², df = ${R.dist.df})` : R.dist.k === 'f' ? ` (F, df = ${R.dist.d1}, ${R.dist.d2})` : ' (standard normal)'}`, ylabel: 'density', xticks: R.dist.k === 'norm' || R.dist.k === 't' ? 2 * x1 : 8, yticks: 4 });
      const ctx = C.ctx;
      const fill = (pred, col, curve) => { ctx.save(); ctx.fillStyle = col; ctx.beginPath(); let open = false; xs.forEach((x, k) => { const y = Math.min((curve || ys)[k], yMax); if (pred(x)) { if (!open) { ctx.moveTo(ax.X(x), ax.Y(0)); open = true; } ctx.lineTo(ax.X(x), ax.Y(y)); } else if (open) { ctx.lineTo(ax.X(xs[k - 1]), ax.Y(0)); ctx.closePath(); open = false; } }); if (open) { ctx.lineTo(ax.X(xs[N]), ax.Y(0)); ctx.closePath(); } ctx.fill(); ctx.restore(); };
      const [lo, hi] = R.crit;
      const inRej = x => (lo != null && x <= lo) || (hi != null && x >= hi);
      if (f.ph >= 2) fill(inRej, 'rgba(220,38,38,.28)');
      if (f.ph >= 3 && f.ph < 5) {
        const s = R.stat, cdf = H.cdfOf(R.dist);
        let pred;
        if (tail === 'right') pred = x => x >= s; else if (tail === 'left') pred = x => x <= s;
        else if (R.dist.k === 'norm' || R.dist.k === 't') pred = x => Math.abs(x) >= Math.abs(s);
        else { const F = cdf(s), other = H.invOf(R.dist)(F < 0.5 ? 1 - F : 1 - F); pred = x => (F < 0.5 ? x <= s || x >= other : x >= s || x <= other); }
        fill(pred, 'rgba(37,99,235,.35)');
      }
      if (alt) { fill(x => !inRej(x), 'rgba(22,163,74,.3)', alt); plot.line(ctx, xs.map((x, k) => [ax.X(x), ax.Y(Math.min(alt[k], yMax))]), '#16a34a', 2.2, [7, 5]); }
      plot.line(ctx, xs.map((x, k) => [ax.X(x), ax.Y(Math.min(ys[k], yMax))]), th.tp, 2.8);
      R.crit.forEach(c => { if (c != null && f.ph >= 2) { plot.line(ctx, [[ax.X(c), ax.Y(0)], [ax.X(c), ax.Y(yMax * 0.85)]], '#dc2626', 1.6, [4, 3]); plot.label(ctx, VCS.fmt(c, 3), ax.X(c), ax.Y(yMax * 0.88), { color: '#dc2626', align: 'center', size: 12, bg: 'rgba(255,255,255,.85)' }); } });
      if (f.ph >= 1) { const sx = ax.X(Math.max(x0, Math.min(x1, R.stat))); plot.line(ctx, [[sx, ax.Y(0)], [sx, ax.Y(yMax * 0.97)]], th.text, 2.6); plot.label(ctx, `${R.sym} = ${VCS.fmt(R.stat, 3)}`, sx, ax.Y(yMax * 0.97) - 4, { color: th.text, align: 'center', size: 13, weight: 800, bg: 'rgba(255,255,255,.85)' }); }
      head.innerHTML = `<span class="ht-pill">${H.T[test].name}</span><span class="ht-pill">${tail === 'two' ? 'two-tailed' : tail + '-tailed'}</span><span class="ht-pill">α = ${alpha}</span>${f.ph >= 3 ? `<span class="ht-pill b">p = ${VCS.fmt(R.p, 4)}</span>` : ''}${f.ph >= 4 ? `<span class="ht-pill ${R.reject ? 'r' : 'g'}">${R.reject ? 'reject H₀' : 'fail to reject H₀'}</span>` : ''}${f.ph === 5 ? `<span class="ht-pill g">power = ${VCS.fmt(1 - f.pw.beta, 3)}</span>` : ''}`;
      calc.innerHTML = f.ph >= 1 ? R.steps.map(s => `${s[0]}: ${s[1]}`).join('\n') : `H₀: ${R.h0}\nH₁: ${R.h0.replace('=', OP[tail])}`;
    }
    function drawForm() {
      form.innerHTML = `<label class="sim-cap">Test <select class="ht-sel">${Object.entries(H.T).map(([k, t]) => `<option value="${k}" ${k === test ? 'selected' : ''}>${t.name}</option>`).join('')}</select></label><div class="ht-fields">${H.T[test].fields.map(([k, l, type]) => `<label>${l}<input data-k="${k}" ${type === 'list' ? 'class="wide"' : 'type="number" step="any"'} value="${vals[k] == null ? '' : Array.isArray(vals[k]) ? vals[k].join(' ') : vals[k]}"></label>`).join('')}<button class="btn btn-sm btn-primary" type="button">Run test</button></div><div class="asm-err" role="status"></div>`;
      const err = form.querySelector('.asm-err');
      form.querySelector('select').addEventListener('change', e => {
        test = e.target.value; const ex = Object.values(H.presets).find(p => p.test === test);
        vals = ex ? JSON.parse(JSON.stringify(ex.v)) : { x1: 24.1, s1: 3.2, n1: 10, x2: 21.3, s2: 2.9, n2: 12 }; note = ex ? ex.note : 'Same data as “Two fertilisers”, without assuming equal variances.';
        if (test === 'z1') mu1 = vals.xbar; drawForm(); syncPower(); kit.setFrames(build(), false);
      });
      form.querySelector('button').addEventListener('click', () => {
        const nv = {};
        for (const inp of form.querySelectorAll('input')) {
          const k = inp.dataset.k, field = H.T[test].fields.find(x => x[0] === k);
          if (field[2] === 'list') { const a = inp.value.split(/[\s,]+/).filter(Boolean).map(Number); if (a.length < 2 || a.some(isNaN)) { err.textContent = `⚠ ${field[1]}: give at least 2 numbers`; return; } nv[k] = a; }
          else { const x = parseFloat(inp.value); if (!isFinite(x)) { err.textContent = `⚠ ${field[1]} must be a number`; return; } nv[k] = x; }
        }
        if (nv.before && nv.before.length !== nv.after.length) { err.textContent = '⚠ before and after need the same length'; return; }
        if (['n', 'n1', 'n2'].some(k => nv[k] != null && (nv[k] < 2 || !Number.isInteger(nv[k])))) { err.textContent = '⚠ sample sizes must be whole numbers ≥ 2'; return; }
        if (['sigma', 's', 's1', 's2', 's2', 'v0'].some(k => nv[k] != null && nv[k] <= 0)) { err.textContent = '⚠ spreads must be positive'; return; }
        if (nv.p0 != null && (nv.p0 <= 0 || nv.p0 >= 1)) { err.textContent = '⚠ p₀ must be between 0 and 1'; return; }
        if ((nv.x != null && (nv.x < 0 || nv.x > nv.n)) || (nv.x1 != null && test.startsWith('p') && (nv.x1 > nv.n1 || nv.x2 > nv.n2))) { err.textContent = '⚠ successes cannot exceed n'; return; }
        vals = nv; note = 'Your data.'; if (test === 'z1') mu1 = vals.xbar; err.textContent = '✔ computed'; Object.values(pb).forEach(b => b.classList.remove('on')); syncPower(); kit.setFrames(build(), false);
      });
    }
    kit.caption('Scenario');
    const pb = {};
    Object.entries(H.presets).forEach(([id, p]) => { pb[id] = kit.button(p.name, () => { load(id); Object.values(pb).forEach(b => b.classList.toggle('on', b === pb[id])); syncTail(); drawForm(); syncPower(); aS.value = alpha; aS.nextElementSibling.textContent = alpha; kit.setFrames(build(), false); }); });
    pb.cafe.classList.add('on');
    kit.caption('Tail');
    const tb = {};
    const syncTail = () => Object.entries(tb).forEach(([k, b]) => b.classList.toggle('on', k === tail));
    [['two', 'Two-tailed'], ['left', 'Left'], ['right', 'Right']].forEach(([k, l]) => { tb[k] = kit.button(l, () => { tail = k; syncTail(); kit.setFrames(build(), true); }); });
    syncTail();
    const aS = kit.slider(ctrl, 'significance α', 0.01, 0.2, 0.01, alpha, v => { alpha = v; kit.setFrames(build(), true); });
    const pwRow = kit.h('div', {}); ctrl.appendChild(pwRow);
    let muS = null;
    function syncPower() {
      pwRow.innerHTML = ''; muS = null;
      if (test !== 'z1') return;
      const se = vals.sigma / Math.sqrt(vals.n), lo = vals.mu0 - 5 * se, hi = vals.mu0 + 5 * se;
      mu1 = Math.max(lo, Math.min(hi, mu1));
      muS = kit.slider(pwRow, 'true mean μ₁ (power step)', +lo.toFixed(2), +hi.toFixed(2), +(se / 10).toFixed(3), +mu1.toFixed(2), v => { mu1 = v; kit.setFrames(build(), true); });
    }
    drawForm(); syncPower();
    return { frames: build(), render };
  });
})();
