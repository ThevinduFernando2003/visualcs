/* VisualCS simulation — Disk scheduling: the head's path over cylinders 0–199 for FCFS, SSTF, SCAN, C-SCAN, LOOK and C-LOOK on the classic queue (slider: starting head position), with total head movement per algorithm, from VCS.osk */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('disk-scheduling', function (kit) {
    const O = VCS.osk, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = plot.canvas(kit.stage, 1000, 440, 'Head movement over cylinders');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const COL = { FCFS: '#dc2626', SSTF: '#d97706', SCAN: '#2563eb', 'C-SCAN': '#7c3aed', LOOK: '#16a34a', 'C-LOOK': '#0891b2' };
    let H = 53;
    const x0 = 60, W = 880, X = c => x0 + c / 199 * W;
    function build() {
      const R = O.ALGS.map(a => O.diskSchedule(a, O.DISK.reqs, H)), by = Object.fromEntries(R.map(r => [r.alg, r])), f = [];
      ['FCFS', 'SSTF', 'SCAN', 'C-SCAN'].forEach((a, s) => f.push({ s, kind: 'path', algs: [a], by, t: `${a}: ${by[a].path.join(' → ')} = ${by[a].total} cylinders`, x: a }));
      f.push({ s: 4, kind: 'path', algs: ['LOOK', 'C-LOOK'], by, t: `LOOK ${by.LOOK.path.join(' → ')} = ${by.LOOK.total} · C-LOOK = ${by['C-LOOK'].total}`, x: 'Turn at the last request.' });
      f.push({ s: 5, kind: 'cmp', R, t: R.map(r => `${r.alg} ${r.total}`).join(' · '), x: 'Total head movement compared.', end: true });
      return f;
    }
    function axis(ctx, th) {
      plot.line(ctx, [[x0, 50], [x0 + W, 50]], th.muted, 1.5);
      [0, 50, 100, 150, 199].forEach(c => plot.label(ctx, String(c), X(c), 42, { size: 11, align: 'center', color: th.muted }));
      O.DISK.reqs.slice().sort((p, q) => p - q).forEach((c, k, a) => { plot.line(ctx, [[X(c), 50], [X(c), 410]], VCS.rgba(th.muted, 0.25), 1, [3, 4]); const near = k > 0 && c - a[k - 1] < 6; plot.label(ctx, String(c), X(c), near ? 438 : 424, { size: 11, weight: 700, align: 'center', color: th.text }); });
    }
    function render(i, fr) {
      cv.clear(); const ctx = cv.ctx, th = plot.theme();
      if (fr.kind === 'path') {
        axis(ctx, th);
        fr.algs.forEach((a, k) => { const p = fr.by[a].path, dy = 330 / Math.max(1, p.length - 1), c = COL[a];
          for (let j = 1; j < p.length; j++) { const jump = j === fr.by[a].jumpAt; plot.line(ctx, [[X(p[j - 1]), 60 + (j - 1) * dy + k * 6], [X(p[j]), 60 + j * dy + k * 6]], c, 3, jump ? [6, 5] : null); }
          p.forEach((v, j) => { ctx.beginPath(); ctx.arc(X(v), 60 + j * dy + k * 6, 6, 0, Math.PI * 2); ctx.fillStyle = c; ctx.fill(); });
          plot.label(ctx, `${a}: ${fr.by[a].total}`, x0 + W - 10, 80 + k * 24, { size: 15, weight: 800, align: 'right', color: c }); });
        plot.label(ctx, `head starts at ${H} · time flows downward · dashed = return sweep`, x0, 20, { size: 12, color: th.muted });
        head.innerHTML = fr.algs.map(a => `<span class="ht-pill">${a}</span>`).join('') + `<span class="ht-pill b">${fr.by[fr.algs[0]].total} cylinders</span>`;
      } else {
        const mx = Math.max(...fr.R.map(r => r.total)), best = Math.min(...fr.R.map(r => r.total));
        fr.R.forEach((r, k) => { const y = 50 + k * 60, w = r.total / mx * 700; ctx.fillStyle = COL[r.alg]; ctx.fillRect(170, y, w, 40); plot.label(ctx, r.alg, 150, y + 26, { size: 15, weight: 800, align: 'right', color: th.text }); plot.label(ctx, `${r.total}${r.total === best ? '  ← least movement' : ''}`, 180 + w, y + 26, { size: 15, weight: 800, color: th.text }); });
        plot.label(ctx, 'SCAN-family start toward 0; C-SCAN and C-LOOK count the return sweep', 500, 420, { size: 12, align: 'center', color: th.muted });
        head.innerHTML = '<span class="ht-pill">COMPARISON</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'starting head position', 0, 199, 1, H, v => { H = Math.round(v); kit.setFrames(build(), true); }, v => `cylinder ${Math.round(v)}`);
    return { frames: build(), render };
  });
})();
