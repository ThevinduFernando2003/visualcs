/* VisualCS simulation — Kubernetes: kube-scheduler filtering and scoring seven Pods onto three nodes by CPU and memory requests (one stays Pending), a ReplicaSet reconciling after a crash, a Deployment rolling update bounded by maxSurge and maxUnavailable (slider: replica count), HPA scaling decisions, and Service label selectors routing only to ready Pods, from VCS.prgb */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('kubernetes', function (kit) {
    const P = VCS.prgb, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = plot.canvas(kit.stage, 1000, 440, 'Scheduling, reconciliation, rollout, autoscaling and Services');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', BLUE = '#2563eb', PURPLE = '#7c3aed', PODC = { 'api-1': '#2563eb', 'api-2': '#0891b2', 'db-0': '#7c3aed', 'worker-1': '#d97706', 'worker-2': '#ca8a04', 'cache-0': '#db2777', 'batch-1': '#dc2626' };
    let R = 4;
    function build() {
      const f = [], sl = P.schedule(P.NODES, P.PODS);
      sl.forEach((l, k) => f.push({ s: 0, panel: 'sched', k, sl, t: l.node ? `${l.pod} requests ${P.PODS[k].cpu}m CPU, ${P.PODS[k].mem} Mi → feasible ${l.feasible.join(', ')} → scores ${l.scores.map(([n, s]) => n + ' ' + s).join(', ')} → bind to ${l.node}` : `${l.pod} requests ${P.PODS[k].cpu}m CPU → no node has that much unreserved → Pending (cluster-wide free CPU is ${P.NODES.reduce((s, n) => s + n.cpu - l.used[n.name].cpu, 0)}m, but split across nodes)`, x: 'Scheduler.' }));
      f.push({ s: 1, panel: 'recon', phase: 0, t: 'ReplicaSet desired 4 · running 4 · nothing to do', x: 'Steady state.' });
      f.push({ s: 1, panel: 'recon', phase: 1, t: `web-c crashes → running 3 · the controller computes ${JSON.stringify(P.reconcile(4, 3))}`, x: 'Drift.' });
      f.push({ s: 1, panel: 'recon', phase: 2, t: 'a replacement Pod web-e is created and scheduled → running 4 again (level-triggered reconciliation)', x: 'Self-healing.' });
      const ro = P.rolling(R, 25, 25); ro.steps.forEach((st, k) => f.push({ s: 2, panel: 'roll', ro, st, k, t: k === 0 ? `rolling update v1 → v2 with ${R} replicas: maxSurge ⌈25% × ${R}⌉ = ${ro.surge}, maxUnavailable ⌊25% × ${R}⌋ = ${ro.unav} → at most ${R + ro.surge} Pods, at least ${R - ro.unav} ready` : k === ro.steps.length - 1 ? `rollout complete: ${st.nw} v2 Pods ready, v1 ReplicaSet scaled to 0 (kept for rollback)` : `round ${k}: create ${st.create} v2 (peak ${st.peak} Pods), remove ${st.kill} v1 → ${st.avail} ready (v1 ${st.old}, v2 ready ${st.newReady})`, x: 'Rolling update.' }));
      [[4, 90, 60], [4, 63, 60], [4, 20, 60], [3, 300, 50]].forEach(([c, m, tg]) => { const d = P.hpa(c, m, tg), r = m / tg, raw = Math.ceil(c * r);
        f.push({ s: 3, panel: 'hpa', c, m, tg, d, x: 'HPA.', t: `${c} Pods at ${m}% CPU vs target ${tg}%: ratio ${r.toFixed(2)}${Math.abs(r - 1) <= 0.1 ? ' is within the 10% tolerance → keep ' + d : ` → ⌈${c} × ${r.toFixed(2)}⌉ = ${raw}${raw !== d ? ' → clamped to max ' + d : ''}`}` }); });
      [[{ app: 'web' }, 'broad selector app=web also catches the canary Pod; the unready web-7f9c-c is excluded'], [{ app: 'web', tier: 'front' }, 'app=web, tier=front → exactly the two ready production Pods']].forEach(([sel, why], k) => f.push({ s: 4 + k, panel: 'svc', sel, ep: P.endpoints(P.CLUSTER, sel), end: k === 1, t: `Service selector ${Object.entries(sel).map(([a, b]) => a + '=' + b).join(', ')} → endpoints ${P.endpoints(P.CLUSTER, sel).join(', ')} · ${why}`, x: 'Service.' }));
      return f;
    }
    const pod = (ctx, th, x, y, w, h, txt, col, alpha, dash, sub) => { ctx.fillStyle = VCS.rgba(col, alpha); ctx.fillRect(x, y, w, h); ctx.strokeStyle = col; ctx.lineWidth = 2; if (dash) ctx.setLineDash([5, 4]); ctx.strokeRect(x, y, w, h); ctx.setLineDash([]); plot.label(ctx, txt, x + w / 2, y + h / 2 + (sub ? -2 : 5), { size: 13, weight: 800, align: 'center', color: th.text }); if (sub) plot.label(ctx, sub, x + w / 2, y + h / 2 + 15, { size: 11, align: 'center', color: th.muted }); };
    function render(i, fr) {
      cv.clear(); const ctx = cv.ctx, th = plot.theme();
      if (fr.panel === 'sched') { const l = fr.sl[fr.k], placed = fr.sl.slice(0, fr.k + 1);
        P.NODES.forEach((n, j) => { const x = 40 + j * 320, top = 70, H = 240; plot.label(ctx, `${n.name} (${n.cpu / 1000} CPU, ${n.mem / 1024} GiB)`, x + 130, top - 30, { size: 14, weight: 800, align: 'center', color: l.node === n.name ? GREEN : th.text });
          [['CPU', 'cpu', n.cpu], ['memory', 'mem', n.mem]].forEach(([lab, key, cap], c) => { const bx = x + 20 + c * 130; ctx.strokeStyle = th.muted; ctx.lineWidth = 1.5; ctx.strokeRect(bx, top, 100, H); plot.label(ctx, lab, bx + 50, top + H + 20, { size: 12, align: 'center', color: th.muted });
            let y = top + H; placed.filter(q => q.node === n.name).forEach(q => { const p = P.PODS.find(z => z.name === q.pod), h = H * p[key] / cap; y -= h; ctx.fillStyle = VCS.rgba(PODC[p.name], q === l ? 0.55 : 0.3); ctx.fillRect(bx + 1, y, 98, h); ctx.strokeStyle = PODC[p.name]; ctx.strokeRect(bx + 1, y, 98, h); if (h > 16) plot.label(ctx, p.name, bx + 50, y + h / 2 + 4, { size: 11, weight: 700, align: 'center', color: th.text }); }); });
          const sc = l.scores.find(s => s[0] === n.name); plot.label(ctx, sc ? `score ${sc[1]}` : 'filtered out', x + 130, top + H + 48, { size: 14, weight: 800, align: 'center', color: sc ? (l.node === n.name ? GREEN : BLUE) : RED }); });
        if (!l.node) plot.label(ctx, `${l.pod}: Pending`, 500, 425, { size: 16, weight: 800, align: 'center', color: RED });
      } else if (fr.panel === 'recon') { const names = ['web-a', 'web-b', 'web-c', 'web-d'];
        plot.label(ctx, 'desired: 4', 200, 80, { size: 20, weight: 800, align: 'center', color: BLUE }); plot.label(ctx, `running: ${fr.phase === 1 ? 3 : 4}`, 200, 120, { size: 20, weight: 800, align: 'center', color: fr.phase === 1 ? RED : GREEN });
        names.forEach((n, k) => { const dead = fr.phase >= 1 && n === 'web-c'; pod(ctx, th, 400 + k * 140, 160, 120, 70, dead && fr.phase === 2 ? 'web-e' : n, dead ? (fr.phase === 2 ? AMBER : RED) : GREEN, 0.22, dead && fr.phase === 1, dead ? (fr.phase === 1 ? 'crashed' : 'replacement') : 'Running'); });
        plot.arrow(ctx, 200, 150, 200, 280, th.muted, { w: 2 }); plot.label(ctx, 'observe → diff → act → repeat', 200, 310, { size: 14, weight: 700, align: 'center', color: PURPLE });
      } else if (fr.panel === 'roll') { const st = fr.st, n = R, maxW = n + fr.ro.surge, w = Math.min(100, 900 / maxW - 10);
        const old = Array.from({ length: st.old }, () => ['v1', BLUE, false]), nw = Array.from({ length: st.nw }, (_, k) => ['v2', GREEN, k >= st.newReady]);
        old.concat(nw).forEach(([v, col, pend], k) => pod(ctx, th, 50 + k * (w + 10), 110, w, 90, v, col, pend ? 0.08 : 0.3, pend, pend ? 'starting' : 'ready'));
        plot.label(ctx, `Pods ${st.old + st.nw} (limit ${maxW}) · ready ${st.avail} (minimum ${n - fr.ro.unav})`, 500, 290, { size: 16, weight: 800, align: 'center', color: th.text });
        const bar = (y, v, lim, col, lab) => { ctx.fillStyle = th.grid; ctx.fillRect(250, y, 500, 18); ctx.fillStyle = VCS.rgba(col, 0.6); ctx.fillRect(250, y, 500 * v / maxW, 18); plot.line(ctx, [[250 + 500 * lim / maxW, y - 5], [250 + 500 * lim / maxW, y + 23]], RED, 2); plot.label(ctx, lab, 240, y + 14, { size: 12, weight: 700, align: 'right', color: th.text }); };
        bar(330, st.peak, maxW, PURPLE, 'peak Pods'); bar(370, st.avail, n - fr.ro.unav, GREEN, 'ready');
      } else if (fr.panel === 'hpa') { plot.label(ctx, 'desired = ⌈current × metric / target⌉ · skip within ±10% · clamp to [1, 10]', 500, 50, { size: 15, weight: 800, align: 'center', color: PURPLE });
        pod(ctx, th, 60, 100, 140, 60, `${fr.c} Pods`, BLUE, 0.2, false, `${fr.m}% CPU`);
        plot.arrow(ctx, 210, 130, 300, 130, th.muted, { w: 2, label: `target ${fr.tg}%` });
        for (let k = 0; k < fr.d; k++) pod(ctx, th, 320 + k * 66, 100, 58, 60, 'Pod', fr.d > fr.c ? GREEN : fr.d < fr.c ? AMBER : BLUE, k < Math.min(fr.c, fr.d) ? 0.3 : 0.15, k >= fr.c);
        plot.label(ctx, `→ ${fr.d} replicas`, 500, 230, { size: 22, weight: 800, align: 'center', color: fr.d > fr.c ? GREEN : fr.d < fr.c ? AMBER : BLUE });
      } else if (fr.panel === 'svc') { pod(ctx, th, 380, 40, 240, 60, 'Service web', PURPLE, 0.2, false, Object.entries(fr.sel).map(([a, b]) => a + '=' + b).join(', '));
        P.CLUSTER.forEach((p, k) => { const x = 30 + k * 192, hit = fr.ep.includes(p.name), match = Object.entries(fr.sel).every(([a, b]) => p.labels[a] === b); pod(ctx, th, x, 250, 175, 80, p.name, hit ? GREEN : match ? AMBER : '#6b7280', hit ? 0.3 : 0.08, !p.ready, Object.entries(p.labels).map(([a, b]) => a + '=' + b).join(' '));
          plot.label(ctx, p.ready ? 'Ready' : 'not ready', x + 87, 350, { size: 12, weight: 700, align: 'center', color: p.ready ? GREEN : RED }); if (hit) plot.arrow(ctx, 500, 104, x + 87, 246, GREEN, { w: 2 }); });
        plot.label(ctx, 'green = endpoint (matches selector and Ready) · amber = matches but not Ready', 500, 410, { size: 13, align: 'center', color: th.muted });
      }
      head.innerHTML = `<span class="ht-pill">${['SCHEDULER', 'RECONCILE', 'ROLLOUT', 'AUTOSCALE', 'SERVICE', 'SELECTOR'][fr.s]}</span><span class="ht-pill b">replicas ${R}</span>`;
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'replicas', 3, 10, 1, R, v => { R = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
