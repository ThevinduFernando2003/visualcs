/* VisualCS simulation — why we test: fault vs error vs failure, the faulty zero counter traced iteration by iteration beside the correct one (sliders: array length, zero position), RIPR conditions lighting up, maturity levels, the size of an input space, and the cost of finding faults late, from VCS.qe */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('testing-foundations-ripr', function (kit) {
    const Q = VCS.qe, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Faults, errors, failures and RIPR');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    const BASE = [2, 7, 5, 9, 4, 8, 6, 3];
    let len = 3, zpos = 0;
    const box = (ctx, x, y, w, h, c, t, s, th, a = 0.12) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, a); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h); ctx.restore(); plot.label(ctx, t, x + w / 2, y + (s ? h / 2 - 2 : h / 2 + 5), { size: 13, weight: 800, align: 'center', color: th.text }); if (s) plot.label(ctx, s, x + w / 2, y + h / 2 + 16, { size: 11, align: 'center', color: th.muted }); };
    function build() {
      const f = [], arr = BASE.slice(0, len); arr[Math.min(zpos, len - 1)] = 0;
      const res = Q.numZero(arr);
      f.push({ s: 0, kind: 'terms', t: 'Fault = static defect (i = 1); error = wrong internal state; failure = wrong external behaviour', x: 'Testing can show the presence of failures, not their absence.' });
      let g = 0, b = 0;
      for (let i = 0; i < arr.length; i++) { if (arr[i] === 0) g++; if (i >= 1 && arr[i] === 0) b++; f.push({ s: 1, kind: 'trace', arr, i, g, b, t: `i = ${i}: arr[${i}] = ${arr[i]} → correct count ${g}, faulty count ${b}${i === 0 ? ' (faulty loop skips index 0)' : ''}`, x: 'The faulty version starts at i = 1: the state is infected from the first pass.' }); }
      f.push({ s: 2, kind: 'ripr', arr, res, t: `[${arr.join(', ')}]: expected ${res.expected}, actual ${res.actual} → ${res.failure ? 'FAILURE: all four RIPR conditions hold' : 'error but no failure: the infection did not propagate'}`, x: 'It fails exactly when the zero is at index 0.' });
      f.push({ s: 3, kind: 'mature', t: 'Maturity: level 0 debugging → 1 show correct → 2 show failures → 3 reduce risk → 4 quality discipline', x: 'Verification: built right. Validation: the right thing.' });
      f.push({ s: 4, kind: 'space', t: `Three 32-bit parameters → 2⁹⁶ ≈ ${Q.inputSpace(3, 32).toExponential(1)} inputs: exhaustive testing is impossible`, x: 'Coverage criteria pick a few powerful tests and give a stopping rule.' });
      f.push({ s: 5, kind: 'cost', t: 'Most faults originate in requirements and design but are found late, where each costs many times more to fix', x: 'Relative costs shown are illustrative; the shape is what matters.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'terms') {
        box(ctx, 60, 70, 260, 120, PURPLE, 'Fault', 'for (i = 1; …) — static defect', th);
        box(ctx, 370, 70, 260, 120, AMBER, 'Error', 'i is 1 on the first pass', th);
        box(ctx, 680, 70, 260, 120, RED, 'Failure', 'returns 0 for [0, 2, 7]', th);
        plot.arrow(ctx, 322, 130, 366, 130, th.muted, { w: 2 }); plot.arrow(ctx, 632, 130, 676, 130, th.muted, { w: 2 });
        plot.label(ctx, 'debugging works backwards: from a failure to the fault', 500, 260, { size: 14, align: 'center', color: th.muted });
        plot.label(ctx, 'doctor analogy: symptoms (failure) · abnormal readings (error) · ailment (fault)', 500, 300, { size: 13, align: 'center', color: th.muted });
        head.innerHTML = '<span class="ht-pill">TERMS</span><span class="ht-pill b">fault · error · failure</span><span class="ht-pill g">not “bug”</span>';
      } else if (fr.kind === 'trace' || fr.kind === 'ripr') {
        const arr = fr.arr, cw = 90, x0 = 500 - arr.length * cw / 2;
        arr.forEach((v, k) => { const on = fr.kind === 'trace' && k === fr.i; ctx.save(); ctx.fillStyle = VCS.rgba(v === 0 ? AMBER : BLUE, on ? 0.45 : 0.12); ctx.strokeStyle = on ? AMBER : SLATE; ctx.lineWidth = on ? 3 : 1.5; ctx.fillRect(x0 + k * cw, 60, cw - 10, 60); ctx.strokeRect(x0 + k * cw, 60, cw - 10, 60); ctx.restore(); plot.label(ctx, String(v), x0 + k * cw + (cw - 10) / 2, 98, { size: 20, weight: 800, align: 'center', color: th.text }); plot.label(ctx, `[${k}]`, x0 + k * cw + (cw - 10) / 2, 140, { size: 11, align: 'center', color: th.muted }); if (k === 0) plot.label(ctx, 'skipped by i = 1', x0 + (cw - 10) / 2, 158, { size: 11, align: 'center', color: PURPLE }); });
        if (fr.kind === 'trace') {
          plot.label(ctx, `correct count: ${fr.g}`, 300, 220, { size: 18, weight: 800, align: 'center', color: GREEN });
          plot.label(ctx, `faulty count: ${fr.b}`, 700, 220, { size: 18, weight: 800, align: 'center', color: fr.g === fr.b ? BLUE : RED });
          plot.label(ctx, fr.g === fr.b ? 'counts agree so far' : 'counts differ: error has reached count', 500, 270, { size: 14, align: 'center', color: fr.g === fr.b ? th.muted : RED });
          head.innerHTML = `<span class="ht-pill">TRACE</span><span class="ht-pill b">i = ${fr.i}</span><span class="ht-pill g">${fr.g} vs ${fr.b}</span>`;
        } else {
          const r = fr.res, cond = [['Reach', r.reach], ['Infect', r.infect], ['Propagate', r.propagate], ['Reveal', r.reveal]];
          cond.forEach(([n, ok], k) => { const x = 90 + k * 220; box(ctx, x, 220, 180, 80, ok ? GREEN : SLATE, n, ok ? '✓' : '✗', th, ok ? 0.3 : 0.06); if (k) plot.arrow(ctx, x - 38, 260, x - 4, 260, th.muted, { w: 2 }); });
          plot.label(ctx, `expected ${r.expected} · actual ${r.actual}`, 500, 350, { size: 18, weight: 800, align: 'center', color: r.failure ? RED : GREEN });
          plot.label(ctx, r.failure ? 'failure observed' : 'test passes despite the fault', 500, 380, { size: 14, align: 'center', color: th.muted });
          head.innerHTML = `<span class="ht-pill">RIPR</span><span class="ht-pill b">[${fr.arr.join(', ')}]</span><span class="ht-pill g">${r.failure ? 'failure' : 'no failure'}</span>`;
        }
      } else if (fr.kind === 'mature') {
        Q.MATURITY.forEach(([n, s], k) => { const x = 60 + k * 180, y = 330 - k * 60; box(ctx, x, y, 170, 60, [SLATE, BLUE, AMBER, GREEN, PURPLE][k], n, s.length > 26 ? s.slice(0, 26) + '…' : s, th, 0.2); });
        plot.label(ctx, 'testers and developers cooperate from level 3', 700, 380, { size: 13, color: th.muted });
        head.innerHTML = '<span class="ht-pill">MATURITY</span><span class="ht-pill b">0 → 4</span><span class="ht-pill g">reduce risk</span>';
      } else if (fr.kind === 'space') {
        const rows = [[1, 8, '1 byte'], [1, 32, '1 int'], [2, 32, '2 ints'], [3, 32, '3 ints']];
        rows.forEach(([k, b, n], j) => { const e = k * b * Math.log10(2), w = e / 30 * 700; ctx.save(); ctx.fillStyle = VCS.rgba([GREEN, BLUE, AMBER, RED][j], 0.55); ctx.fillRect(200, 70 + j * 80, w, 50); ctx.restore(); plot.label(ctx, n, 185, 100 + j * 80, { size: 13, align: 'right', color: th.text }); plot.label(ctx, `10^${e.toFixed(1)}`, 210 + w, 100 + j * 80, { size: 14, weight: 800, color: th.text }); });
        plot.label(ctx, 'at a billion tests a second, 2⁹⁶ inputs take ≈ 2.5 × 10¹² years', 500, 400, { size: 13, align: 'center', color: th.muted });
        head.innerHTML = '<span class="ht-pill">INPUT SPACE</span><span class="ht-pill b">2⁹⁶</span><span class="ht-pill g">need criteria</span>';
      } else if (fr.kind === 'cost') {
        const ph = ['Requirements', 'Design', 'Unit', 'Integration', 'System', 'Field'], cost = [1, 3, 5, 10, 20, 50], mx = 50;
        ph.forEach((n, k) => { const x = 110 + k * 140, h = cost[k] / mx * 280; ctx.save(); ctx.fillStyle = VCS.rgba(k < 2 ? GREEN : k < 4 ? AMBER : RED, 0.55); ctx.fillRect(x, 360 - h, 90, h); ctx.restore(); plot.label(ctx, `${cost[k]}×`, x + 45, 350 - h, { size: 14, weight: 800, align: 'center', color: th.text }); plot.label(ctx, n, x + 45, 380, { size: 12, align: 'center', color: th.muted }); });
        plot.label(ctx, 'relative cost to fix a fault found in each phase (illustrative)', 500, 50, { size: 13, align: 'center', color: th.muted });
        head.innerHTML = '<span class="ht-pill">COST</span><span class="ht-pill b">early is cheap</span><span class="ht-pill g">test first</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'array length', 2, 8, 1, len, v => { len = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    kit.slider(ctrl, 'zero position', 0, 7, 1, zpos, v => { zpos = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
