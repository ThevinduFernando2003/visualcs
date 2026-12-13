/* VisualCS simulation — DevOps and CI/CD: commits through the pipeline, DORA metrics, traffic shifting per deployment strategy, a faulty release with automatic rollback, an IaC plan and the DevOps loop (all animated) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('devops-cicd', function (kit) {
    const D = VCS.devops, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Commits flowing through a CI/CD pipeline, delivery metrics, deployment strategies under a faulty release, and an infrastructure plan');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    const SC = { 'Big-bang': RED, Rolling: AMBER, 'Blue-green': BLUE, Canary: GREEN };
    let bug = 0.08, M = D.dora(), R;
    const pc = x => Math.round(x * 100) + '%';
    function build() {
      R = Object.keys(D.STRATS).map(n => D.release(n, bug));
      return [
        { s: 0, ph: 'pipe', t: `The pipeline: ${D.STAGES.reduce((a, s) => a + s[1], 0)} minutes per green run`, x: 'Each commit runs every stage in order. A red stage stops the run; the developer fixes it and pushes again. Nobody merges on top of a broken build.' },
        { s: 1, ph: 'dora', t: 'DORA metrics over four weeks', x: 'Continuous delivery deploys every commit; the old process released once a week. Small batches mean shorter lead times, fewer failed releases and quicker recovery.' },
        { s: 2, ph: 'strat', t: 'How each strategy shifts traffic', x: 'Share of users on the new version over 30 minutes (deploy starts at minute 5). Big-bang has downtime; rolling replaces instances in batches; blue-green switches at once; canary expands in steps.' },
        { s: 3, ph: 'incident', t: `A buggy release (${Math.round(bug * 100)}% of its requests fail)`, x: 'The alert fires when the new version’s error rate stays above 2% for 3 minutes; rollback happens the next minute. Red area = requests failed because of the release.' },
        { s: 4, ph: 'iac', t: 'Infrastructure as Code: plan', x: 'The desired state lives in version control. The tool compares it with what actually exists and plans the minimum changes: create, update in place, destroy.' },
        { s: 5, ph: 'loop', t: 'The DevOps loop', x: 'Plan, code, build, test (Dev) — release, deploy, operate, monitor (Ops). One team owns the whole loop; measurements feed the next plan.', end: true }
      ];
    }
    function draw(i, fr, t) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      const can = R.find(r => r.name === 'Canary'), bb = R.find(r => r.name === 'Big-bang');
      head.innerHTML = `<span class="ht-pill b">${M.cd.perWeek} deploys/week</span><span class="ht-pill">lead ${M.cd.leadH.toFixed(1)} h vs ${M.wk.leadH.toFixed(0)} h</span><span class="ht-pill g">canary impact ${can.impact}</span><span class="ht-pill r">big-bang impact ${bb.impact}</span>`;
      if (fr.ph === 'pipe') {
        const x0 = 110, cw = 125, runs = M.runs.slice(0, 15), n = Math.ceil(t * runs.length);
        D.STAGES.forEach((s, k) => { plot.label(ctx, s[0], x0 + k * cw + cw / 2, 20, { size: 11, weight: 800, align: 'center' }); plot.label(ctx, `${s[1]} min`, x0 + k * cw + cw / 2, 34, { size: 10, align: 'center', color: th.muted }); });
        let c = 0;
        runs.slice(0, n).forEach((r, j) => {
          const y = 44 + j * 23; if (j === 0 || runs[j - 1].ok) c++;
          plot.label(ctx, `commit ${c}${j && !runs[j - 1].ok ? ' (fix)' : ''}`, 10, y + 15, { size: 11, mono: true, weight: 700, color: r.ok ? th.text : RED });
          const upto = r.ok ? D.STAGES.length : r.failAt + 1;
          for (let k = 0; k < upto; k++) { const bad = !r.ok && k === r.failAt; ctx.fillStyle = VCS.rgba(bad ? RED : GREEN, bad ? 0.55 : 0.3); ctx.fillRect(x0 + k * cw + 2, y + 2, cw - 4, 18); if (bad) plot.label(ctx, '✘ fails', x0 + k * cw + cw / 2, y + 15, { size: 10, weight: 800, align: 'center', color: '#fff' }); }
          if (r.ok) plot.label(ctx, '✔ live', x0 + D.STAGES.length * cw - 6, y + 15, { size: 10, weight: 800, align: 'right', color: GREEN });
        });
        calc.textContent = `first-time pass rate ${pc(M.firstPass)} over ${M.runs.length} runs; a failure costs only the minutes up to the failing stage plus a quick fix`;
        return;
      }
      if (fr.ph === 'dora') {
        const met = [['Deployments per week', M.cd.perWeek, M.wk.perWeek, x => x.toFixed(0), true], ['Lead time (hours)', M.cd.leadH, M.wk.leadH, x => x.toFixed(1), false], ['Change failure rate', M.cd.cfr, M.wk.cfr, pc, false], ['Time to restore (min)', M.cd.mttr, M.wk.mttr, x => x.toFixed(0), false]];
        met.forEach(([nm, a, b, f, hi], k) => {
          const x0 = 30 + (k % 2) * 490, y0 = 30 + Math.floor(k / 2) * 185, mx = Math.max(a, b) || 1;
          plot.label(ctx, nm + (hi ? ' (higher is better)' : ' (lower is better)'), x0, y0, { size: 13, weight: 800 });
          [['continuous delivery', a, GREEN], ['weekly release', b, RED]].forEach(([lab, v, col], j) => { const y = y0 + 22 + j * 60, w = 380 * v / mx * Math.min(1, t * 1.3); plot.label(ctx, lab, x0, y + 14, { size: 11, color: th.muted }); ctx.fillStyle = VCS.rgba(col, 0.6); ctx.fillRect(x0, y + 20, Math.max(2, w), 24); plot.label(ctx, f(v), x0 + Math.max(2, w) + 8, y + 37, { size: 13, weight: 800, mono: true }); });
        });
        calc.textContent = `P(a weekly batch of 20 changes contains a bad one) = 1 − 0.95²⁰ = ${pc(1 - Math.pow(0.95, 20))} — and finding it among 20 changes is slow`;
        return;
      }
      if (fr.ph === 'strat' || fr.ph === 'incident') {
        const rows = fr.ph === 'strat' ? Object.keys(D.STRATS).map(n => D.release(n, 0)) : R;
        rows.forEach((r, k) => {
          const x0 = 50 + (k % 2) * 490, y0 = 30 + Math.floor(k / 2) * 185, W = 420, H = 120, X = m => x0 + m / 29 * W, Y = v => y0 + 20 + H - v * H;
          plot.label(ctx, r.name + (fr.ph === 'incident' ? ` — ${r.impact} failed${r.detected != null ? `, rolled back after min ${r.detected}` : ''}` : ''), x0, y0 + 8, { size: 12, weight: 800, color: SC[r.name] });
          ctx.strokeStyle = th.axis; ctx.strokeRect(x0, y0 + 20, W, H);
          const upto = Math.ceil(t * 30);
          r.rows.slice(0, upto).forEach((q, m) => {
            if (q.frac === null) { ctx.fillStyle = VCS.rgba(RED, 0.5); ctx.fillRect(X(m), y0 + 20, W / 29, H); return; }
            ctx.fillStyle = VCS.rgba(SC[r.name], 0.3); ctx.fillRect(X(m), Y(q.frac), W / 29, q.frac * H);
            if (fr.ph === 'incident' && q.frac > 0) { ctx.fillStyle = VCS.rgba(RED, 0.75); ctx.fillRect(X(m), Y(q.frac), W / 29, Math.max(1, q.frac * H * Math.min(1, bug * 5))); }
          });
          if (fr.ph === 'incident' && r.detected != null && upto > r.detected) { plot.line(ctx, [[X(r.detected + 1), y0 + 20], [X(r.detected + 1), y0 + 20 + H]], RED, 2, [4, 3]); plot.label(ctx, 'rollback', X(r.detected + 1) + 4, y0 + 34, { size: 10, weight: 800, color: RED }); }
          plot.label(ctx, '0', x0 - 6, y0 + 20 + H, { size: 10, align: 'right', color: th.muted }); plot.label(ctx, '100%', x0 - 6, y0 + 28, { size: 10, align: 'right', color: th.muted }); plot.label(ctx, 'minute 29', x0 + W, y0 + H + 36, { size: 10, align: 'right', color: th.muted });
        });
        calc.textContent = fr.ph === 'strat' ? 'shaded height = share of traffic on the new version; red = downtime' : `requests failed because of the release: ${R.map(r => `${r.name} ${r.impact}`).join(' · ')}`;
        return;
      }
      if (fr.ph === 'iac') {
        const P = D.plan(), cols = [['desired (in git)', D.DESIRED, 30], ['actual (in the cloud)', D.ACTUAL, 330]];
        cols.forEach(([nm, obj, x0]) => { plot.label(ctx, nm, x0, 26, { size: 13, weight: 800, color: PURPLE }); Object.entries(obj).forEach(([k, v], j) => { plot.label(ctx, k, x0, 54 + j * 44, { size: 12, weight: 800, mono: true }); plot.label(ctx, Object.entries(v).map(([a, b]) => `${a}=${b}`).join(' '), x0 + 10, 72 + j * 44, { size: 11, mono: true, color: th.muted }); }); });
        plot.label(ctx, 'plan', 640, 26, { size: 13, weight: 800, color: PURPLE });
        const OP = { create: ['+', GREEN], update: ['~', AMBER], destroy: ['−', RED], 'no-op': ['=', GREY] };
        P.items.slice(0, Math.ceil(t * P.items.length)).forEach((x, j) => { const [sym, col] = OP[x.op]; ctx.fillStyle = VCS.rgba(col, 0.14); ctx.fillRect(630, 38 + j * 44, 350, 38); plot.label(ctx, `${sym} ${x.k}`, 640, 56 + j * 44, { size: 13, weight: 800, mono: true, color: col }); plot.label(ctx, x.diff.join(', ') || x.op, 660, 72 + j * 44, { size: 11, mono: true, color: th.muted }); });
        calc.textContent = `Plan: ${P.create} to add, ${P.update} to change, ${P.destroy} to destroy, ${P.same} unchanged — apply it twice and the second plan is empty (idempotent)`;
        return;
      }
      const ph = ['plan', 'code', 'build', 'test', 'release', 'deploy', 'operate', 'monitor'], n = Math.ceil(t * 8);
      const XY = [[300, 85], [200, 160], [200, 250], [300, 318], [700, 85], [800, 160], [800, 250], [700, 318]];
      ctx.save(); ctx.strokeStyle = VCS.rgba(PURPLE, 0.45); ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(330, 200, 170, 120, 0, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.ellipse(670, 200, 170, 120, 0, 0, 7); ctx.stroke(); ctx.restore();
      for (let k = 0; k < n; k++) { const [x, y] = XY[k], dev = k < 4; ctx.save(); ctx.beginPath(); ctx.arc(x, y, 38, 0, 7); ctx.fillStyle = plot.theme().surface; ctx.fill(); ctx.fillStyle = VCS.rgba(dev ? BLUE : GREEN, 0.2); ctx.fill(); ctx.strokeStyle = dev ? BLUE : GREEN; ctx.lineWidth = 2; ctx.stroke(); ctx.restore(); plot.label(ctx, ph[k], x, y + 5, { size: 13, weight: 800, align: 'center' }); }
      
      plot.label(ctx, 'Dev', 330, 205, { size: 22, weight: 800, align: 'center', color: BLUE }); plot.label(ctx, 'Ops', 670, 205, { size: 22, weight: 800, align: 'center', color: GREEN });
      calc.textContent = 'principles: shared responsibility · automate everything you can · measure first, change later';
    }
    function render(i, fr, o) { plot.animate(C, o && o.animate, fr.ph === 'pipe' || fr.ph === 'incident' ? 1700 : 1300, tt => draw(i, fr, tt)); }
    kit.slider(ctrl, 'bug rate', 0, 0.2, 0.01, bug, v => { bug = v; kit.setFrames(build(), true); }, v => Math.round(v * 100) + '%');
    return { frames: build(), render };
  });
})();
