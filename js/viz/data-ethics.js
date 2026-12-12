/* VisualCS simulation — per-group confusion matrices and fairness metrics under threshold policies; k-anonymity by generalising quasi-identifiers */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('data-ethics', function (kit) {
    const F = VCS.fair, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = kit.h('div', {}); kit.stage.appendChild(cv);
    const C = plot.canvas(cv, 1000, 330, 'Score histograms for groups A and B with decision thresholds');
    const side = kit.h('div', { class: 'gt-side', style: 'overflow-x:auto' }); kit.stage.appendChild(side);
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ed = kit.h('div', { class: 'lp-panel' }); kit.below.appendChild(ed);
    const ctrl = kit.h('div', { class: 'sliders' }); kit.below.appendChild(ctrl);
    const P = F.population(21);
    const pc = x => Math.round(x * 1000) / 10 + '%', d3 = x => (Math.round(x * 1000) / 1000).toFixed(3).replace('-', '−');
    const PN = { single: 'One threshold for all', parity: 'Demographic parity', opportunity: 'Equal opportunity' };
    let mode = 'fair', pol = 'opportunity', t = 0.5;
    const LV = [[0, 0, true, 'Raw table: names are direct identifiers'], [0, 0, false, 'Drop names — still unique by age + postcode'], [1, 0, false, 'Generalise age into 10-year bands'], [1, 2, false, 'Also truncate postcode to 3 digits'], [2, 3, false, 'Coarser: age < 40 / ≥ 40, postcode 10***']];
    function build() {
      if (mode === 'priv') return LV.map(([a, z, names, title], j) => { const K = F.anonymise(a, z); return { s: 5, ph: j, a, z, names, t: `${title}: k = ${K.k}`, x: j === 0 ? 'Anyone who knows a name can read that person’s condition directly.' : j === 1 ? 'Without names, age + postcode is still unique for every row — link it with a public list (electoral roll, social media) and people are re-identified. k = 1.' : `Equivalence classes (same generalised age + postcode) have sizes ${K.groups.map(g => g.length).join(', ')}: the table is ${K.k}-anonymous. ${K.l === 1 ? 'But at least one class has only one distinct condition (l = 1): an attacker who knows someone is in it learns their diagnosis anyway — the homogeneity attack.' : `Every class has ≥ ${K.l} different conditions (l-diversity = ${K.l}).`}`, end: j === LV.length - 1 }; });
      const M1 = F.metrics(P, t, t), po = F.policy(P, pol, t), M2 = F.metrics(P, po.tA, po.tB);
      return [
        { s: 0, ph: 0, t: `500 applicants: base rates A ${pc(M1.A.base)}, B ${pc(M1.B.base)}`, x: 'Bars are model scores; green = would repay, red = would default. Group B’s scores sit lower — partly real difference, partly biased history and proxies. The model approves anyone at or above the threshold.' },
        { s: 1, ph: 1, t: `One threshold t = ${t} for everyone`, x: `Per-group confusion matrices: approved & repays = TP, approved & defaults = FP, rejected & would repay = FN, rejected & defaults = TN. Overall accuracy ${pc(M1.acc)}.` },
        { s: 2, ph: 2, t: `Selection rates ${pc(M1.A.sel)} vs ${pc(M1.B.sel)} → DI = ${d3(M1.di)}`, x: `Demographic parity difference = ${d3(M1.dp)}. Disparate impact = lower rate ÷ higher rate = ${d3(M1.di)} ${M1.di < 0.8 ? '— below the 0.8 (four-fifths) rule of thumb.' : '— passes the 0.8 rule.'}` },
        { s: 3, ph: 3, t: `TPR ${pc(M1.A.tpr)} vs ${pc(M1.B.tpr)} → equal-opportunity gap ${d3(M1.eo)}`, x: `Of the people who would repay, group B’s are approved less often. FPR: A ${pc(M1.A.fpr)}, B ${pc(M1.B.fpr)}; equalised-odds gap = ${d3(M1.eodds)}. Precision (PPV): A ${pc(M1.A.ppv)}, B ${pc(M1.B.ppv)}.` },
        { s: 4, ph: 4, t: `Policy: ${PN[pol]} → tA = ${po.tA}, tB = ${po.tB}`, x: pol === 'single' ? 'No adjustment: both groups face the same threshold.' : `Post-processing: group B’s threshold is moved until its ${pol === 'parity' ? 'selection rate' : 'true positive rate'} matches group A’s. Accuracy ${pc(M1.acc)} → ${pc(M2.acc)}.` },
        { s: 5, ph: 5, t: 'Trade-offs: no policy zeroes every gap', x: `Because the base rates differ (${pc(M1.A.base)} vs ${pc(M1.B.base)}), equalising one criterion leaves gaps in others. Which one matters is an ethical and legal choice — the table makes it explicit.`, end: true }
      ];
    }
    function hist(ctx, box, g, th1, label) {
      const B = 20, cnt = Array.from({ length: B }, () => [0, 0]);
      P.filter(p => p.g === g).forEach(p => { cnt[Math.min(B - 1, Math.floor(p.s * B))][p.y]++; });
      const mx = Math.max(...cnt.map(c => c[0] + c[1])) * 1.1;
      const A = plot.axes(ctx, box, [0, 1], [0, mx], { xticks: 10, yticks: 3, yfmt: v => String(Math.round(v)) });
      if (th1 != null) { ctx.fillStyle = 'rgba(37,99,235,.06)'; ctx.fillRect(A.X(th1), box.y, A.X(1) - A.X(th1), box.h); }
      cnt.forEach((c, b) => { const x0 = A.X(b / B) + 1, x1 = A.X((b + 1) / B) - 1; ctx.fillStyle = 'rgba(220,38,38,.6)'; ctx.fillRect(x0, A.Y(c[0]), x1 - x0, A.Y(0) - A.Y(c[0])); ctx.fillStyle = 'rgba(22,163,74,.65)'; ctx.fillRect(x0, A.Y(c[0] + c[1]), x1 - x0, A.Y(c[0]) - A.Y(c[0] + c[1])); });
      if (th1 != null) { plot.line(ctx, [[A.X(th1), box.y - 4], [A.X(th1), box.y + box.h]], '#2563eb', 3); plot.label(ctx, `t = ${th1} → approve`, A.X(th1) + 5, box.y + 12, { size: 11, color: '#2563eb', weight: 800 }); }
      plot.label(ctx, label, 8, box.y + box.h / 2, { size: 13, weight: 800 });
    }
    const cm = (S, title) => `<table class="data"><thead><tr><th colspan="3">${title}</th></tr><tr><th></th><th>approved</th><th>rejected</th></tr></thead><tbody><tr><th>would repay</th><td class="ok">TP ${S.TP}</td><td class="bad">FN ${S.FN}</td></tr><tr><th>would default</th><td class="bad">FP ${S.FP}</td><td class="ok">TN ${S.TN}</td></tr></tbody></table>`;
    function renderPriv(fr) {
      C.clear(); cv.style.display = 'none';
      const K = F.anonymise(fr.a, fr.z), keys = [...new Set(K.rows.map(r => r.qa + '|' + r.qz))], PAL = ['#dbeafe', '#dcfce7', '#fef3c7', '#ede9fe', '#fee2e2', '#cffafe'];
      const cls = r => keys.indexOf(r.qa + '|' + r.qz);
      const homog = new Set(K.groups.filter(g => new Set(g.map(r => r.cond)).size === 1 && g.length > 1).map(g => g[0].qa + '|' + g[0].qz));
      side.innerHTML = `<table class="data"><thead><tr><th>name</th><th>age</th><th>postcode</th><th>condition</th><th>class size</th></tr></thead><tbody>${K.rows.map(r => { const k = r.qa + '|' + r.qz, n = K.groups.find(g => g[0].qa + '|' + g[0].qz === k).length; return `<tr style="background:${fr.ph >= 2 ? PAL[cls(r) % PAL.length] : 'transparent'}"><td style="${fr.names ? '' : 'text-decoration:line-through;opacity:.4'}">${r.name}</td><td>${r.qa}</td><td>${r.qz}</td><td class="${homog.has(k) ? 'bad' : ''}">${r.cond}</td><td class="${n === 1 ? 'bad' : n >= 3 ? 'ok' : ''}">${n}</td></tr>`; }).join('')}</tbody></table>`;
      calc.textContent = `quasi-identifiers: age (level ${fr.a}), postcode (level ${fr.z})   classes: ${K.groups.length}   k = ${K.k}   l-diversity = ${K.l}`;
      head.innerHTML = `<span class="ht-pill">k-anonymity</span><span class="ht-pill ${K.k >= 3 ? 'g' : 'r'}">k = ${K.k}</span><span class="ht-pill ${K.l >= 2 ? 'g' : 'r'}">l = ${K.l}</span>`;
    }
    function render(i, fr) {
      if (mode === 'priv') return renderPriv(fr);
      cv.style.display = ''; C.clear(); const ctx = C.ctx;
      const po = fr.ph >= 4 ? F.policy(P, pol, t) : { tA: t, tB: t }, show = fr.ph >= 1;
      hist(ctx, { x: 90, y: 14, w: 880, h: 120 }, 'A', show ? po.tA : null, 'Group A');
      hist(ctx, { x: 90, y: 180, w: 880, h: 120 }, 'B', show ? po.tB : null, 'Group B');
      plot.label(ctx, 'model score →', 940, 326, { size: 11, align: 'right', color: plot.theme().muted });
      const M = F.metrics(P, po.tA, po.tB);
      if (fr.ph === 0) side.innerHTML = '';
      else if (fr.ph <= 4) side.innerHTML = `<div class="pl-split">${cm(M.A, `Group A (t = ${po.tA})`)}${cm(M.B, `Group B (t = ${po.tB})`)}</div><table class="data" style="margin-top:.5rem"><thead><tr><th>metric</th><th>A</th><th>B</th><th>gap / ratio</th></tr></thead><tbody>${fr.ph >= 2 || fr.ph === 4 ? `<tr><td>selection rate</td><td>${pc(M.A.sel)}</td><td>${pc(M.B.sel)}</td><td class="${M.di < 0.8 ? 'bad' : 'ok'}">DP ${d3(M.dp)} · DI ${d3(M.di)}</td></tr>` : ''}${fr.ph >= 3 ? `<tr><td>TPR</td><td>${pc(M.A.tpr)}</td><td>${pc(M.B.tpr)}</td><td class="${Math.abs(M.eo) > 0.05 ? 'bad' : 'ok'}">EO ${d3(M.eo)}</td></tr><tr><td>FPR</td><td>${pc(M.A.fpr)}</td><td>${pc(M.B.fpr)}</td><td>EOdds ${d3(M.eodds)}</td></tr><tr><td>precision</td><td>${pc(M.A.ppv)}</td><td>${pc(M.B.ppv)}</td><td>${d3(M.pp)}</td></tr>` : ''}<tr><td>accuracy</td><td>${pc(M.A.acc)}</td><td>${pc(M.B.acc)}</td><td>overall ${pc(M.acc)}</td></tr></tbody></table>`;
      else side.innerHTML = `<table class="data"><thead><tr><th>policy (tA = ${t})</th><th>tB</th><th>accuracy</th><th>DP diff</th><th>DI</th><th>EO gap</th><th>EOdds</th><th>precision gap</th></tr></thead><tbody>${['single', 'parity', 'opportunity'].map(k => { const q = F.policy(P, k, t), m = F.metrics(P, q.tA, q.tB); return `<tr><td class="${k === pol ? 'hl' : ''}">${PN[k]}</td><td>${q.tB}</td><td>${pc(m.acc)}</td><td class="${Math.abs(m.dp) < 0.02 ? 'ok' : ''}">${d3(m.dp)}</td><td class="${m.di < 0.8 ? 'bad' : 'ok'}">${d3(m.di)}</td><td class="${Math.abs(m.eo) < 0.02 ? 'ok' : ''}">${d3(m.eo)}</td><td>${d3(m.eodds)}</td><td>${d3(m.pp)}</td></tr>`; }).join('')}</tbody></table>`;
      calc.textContent = `thresholds A ${po.tA}, B ${po.tB}   accuracy ${pc(M.acc)}   DI ${d3(M.di)}   EO gap ${d3(M.eo)}`;
      head.innerHTML = `<span class="ht-pill">Fairness audit</span><span class="ht-pill b">${fr.ph >= 4 ? PN[pol] : 'one threshold'}</span>${fr.ph >= 2 ? `<span class="ht-pill ${M.di < 0.8 ? 'r' : 'g'}">DI ${d3(M.di)}</span>` : ''}`;
    }
    function drawEd() {
      ed.innerHTML = ''; ctrl.innerHTML = '';
      if (mode !== 'fair') return;
      const row = kit.h('div', { class: 'lp-row' }); ed.appendChild(row);
      row.appendChild(kit.h('span', { class: 'sim-cap' }, 'Policy (frame 5)'));
      Object.entries(PN).forEach(([k, n]) => { const b = kit.h('button', { class: 'btn btn-sm' + (k === pol ? ' on' : ''), type: 'button' }, n); b.addEventListener('click', () => { pol = k; drawEd(); kit.setFrames(build(), true); }); row.appendChild(b); });
      kit.slider(ctrl, 'threshold t (group A, and B under one threshold)', 0.2, 0.8, 0.05, t, v => { t = Math.round(v * 100) / 100; kit.setFrames(build(), true); });
    }
    kit.caption('Mode');
    const mb = {};
    const setMode = m => { mode = m; Object.entries(mb).forEach(([x, b]) => b.classList.toggle('on', x === m)); drawEd(); kit.setFrames(build(), false); };
    mb.fair = kit.button('Fairness metrics', () => setMode('fair'));
    mb.priv = kit.button('Privacy: k-anonymity', () => setMode('priv'));
    mb.fair.classList.add('on');
    drawEd();
    return { frames: build(), render };
  });
})();
