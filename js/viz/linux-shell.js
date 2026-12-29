/* VisualCS simulation — The Linux shell: a 12-line access log pushed through grep | cut | sort | uniq -c | sort -rn | head stage by stage (slider: which HTTP status to count), exit statuses with && / || and pipefail, glob expansion over a directory with hidden files, and permission bits with chmod and umask, from VCS.prgb */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('linux-shell', function (kit) {
    const P = VCS.prgb, plot = VCS.plot, STATUSES = ['500', '404', '200'];
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = plot.canvas(kit.stage, 1000, 440, 'Shell pipeline, exit status, globs and permissions');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', BLUE = '#2563eb', PURPLE = '#7c3aed';
    let si = 0;
    function build() {
      const code = STATUSES[si], cmds = [['grep', ` ${code} `], ['cut', '-d', ' ', '-f', '3'], ['sort'], ['uniq', '-c'], ['sort', '-rn'], ['head', '-n', '3']], r = P.pipeline(cmds), f = [];
      const label = c => c[0] === 'cut' ? 'cut -d" " -f3' : c[0] === 'grep' ? `grep "${c[1]}"` : c.join(' ');
      f.push({ s: 0, panel: 'pipe', k: -1, cmds, r, label, t: `cat access.log: ${P.LOG.length} lines — timestamp, method, path, status, latency`, x: 'Input.' });
      r.stages.forEach((st, k) => f.push({ s: 1, panel: 'pipe', k, cmds, r, label, t: `| ${label(cmds[k])} → ${st.out.length} line${st.out.length === 1 ? '' : 's'}${cmds[k][0] === 'sort' && k === 2 ? ' (equal paths now adjacent, ready for uniq)' : cmds[k][0] === 'uniq' ? ' (adjacent duplicates collapsed with counts)' : ''}`, x: 'Pipeline stage.' }));
      const nf = P.pipeline([['grep', 'DELETE'], ['wc', '-l']]), nfp = P.pipeline([['grep', 'DELETE'], ['wc', '-l']], P.LOG, true);
      [[['test', 0], '&&', ['build', 0], '||', ['notify', 0]], [['test', 1], '&&', ['build', 0], '||', ['notify', 0]], [['test', 0], '&&', ['build', 1], '||', ['notify', 0]]].forEach(items => { const a = P.andOr(items); f.push({ s: 2, panel: 'andor', items, a, t: `${items.map(x => typeof x === 'string' ? x : `${x[0]}(${x[1] ? 'fails' : 'ok'})`).join(' ')} → runs ${a.ran.join(', ')}; final status ${a.status}`, x: '&& and ||.' }); });
      f.push({ s: 2, panel: 'pf', nf, nfp, t: `grep DELETE log | wc -l prints ${nf.out[0]} with status ${nf.status} (wc succeeded) — with set -o pipefail the status is ${nfp.status} (grep found nothing)`, x: 'pipefail.' });
      ['*', '*.log', 'data?.csv', 'report-202[56].csv', '.*'].forEach(g => { const m = P.glob(g, P.FILES); f.push({ s: 3, panel: 'glob', g, m, t: `${g} expands to ${m.length ? m.join(' ') : '(nothing)'}${g === '*' ? ' — the dotfiles .env and .hidden.log are skipped' : g === 'data?.csv' ? ' — ? is exactly one character, so data10.csv is out' : ''}`, x: 'Globbing.' }); });
      [[0o754, null], [0o640, null], [0o022, 'umask'], [0o077, 'umask']].forEach(([m, kind], k) => f.push({ s: kind ? 5 : 4, panel: 'perm', m, kind, end: k === 3, t: kind ? `umask ${P.oct(m)}: new files ${P.oct(P.umask(m, false))} (${P.permStr(P.umask(m, false))}), new directories ${P.oct(P.umask(m, true))} (${P.permStr(P.umask(m, true))})` : `chmod ${P.oct(m)} → ${P.permStr(m)}: each digit is r 4 + w 2 + x 1 for user, group, other`, x: 'Permissions.' }));
      return f;
    }
    function render(i, fr) {
      cv.clear(); const ctx = cv.ctx, th = plot.theme();
      if (fr.panel === 'pipe') { const k = fr.k, lines = k < 0 ? P.LOG : fr.r.stages[k].out, names = ['cat'].concat(fr.cmds.map(fr.label)), counts = [P.LOG.length].concat(fr.r.stages.map(s => s.out.length));
        names.forEach((n, j) => { const x = 20 + j * 140, on = j === k + 1, done = j <= k + 1; ctx.fillStyle = on ? VCS.rgba(GREEN, 0.25) : done ? VCS.rgba(BLUE, 0.1) : th.surface; ctx.fillRect(x, 20, 125, 56); ctx.strokeStyle = on ? GREEN : done ? BLUE : th.grid; ctx.lineWidth = on ? 3 : 1.5; ctx.strokeRect(x, 20, 125, 56);
          plot.label(ctx, n, x + 62, 43, { size: 12, mono: true, weight: 800, align: 'center', color: th.text }); plot.label(ctx, done ? counts[j] + ' lines' : '', x + 62, 64, { size: 12, align: 'center', color: on ? GREEN : th.muted }); if (j) plot.label(ctx, '|', x - 9, 54, { size: 20, weight: 800, align: 'center', color: th.muted }); });
        if (k >= 0) lines.slice(0, 12).forEach((l, j) => plot.label(ctx, l, 40, 115 + j * 25, { size: 14, mono: true, color: GREEN }));
        if (k < 0) P.LOG.forEach((l, j) => { if (l.includes(' ' + STATUSES[si] + ' ')) { ctx.fillStyle = VCS.rgba(AMBER, 0.18); ctx.fillRect(34, 98 + j * 25, 560, 23); } });
        if (k < 0) P.LOG.forEach((l, j) => plot.label(ctx, l, 40, 115 + j * 25, { size: 14, mono: true, color: th.text }));
      } else if (fr.panel === 'andor') { const xs = [130, 500, 870]; let j = 0;
        fr.items.forEach(it => { if (typeof it === 'string') { plot.label(ctx, it, (xs[j - 1] + xs[j]) / 2, 200, { size: 26, mono: true, weight: 800, align: 'center', color: PURPLE }); return; }
          const ran = fr.a.ran.includes(it[0]), col = !ran ? th.muted : it[1] ? RED : GREEN, x = xs[j++]; ctx.fillStyle = ran ? VCS.rgba(col, 0.2) : th.surface; ctx.fillRect(x - 100, 150, 200, 90); ctx.lineWidth = ran ? 3 : 1.5; ctx.strokeStyle = col; ctx.setLineDash(ran ? [] : [6, 5]); ctx.strokeRect(x - 100, 150, 200, 90); ctx.setLineDash([]);
          plot.label(ctx, it[0], x, 188, { size: 20, mono: true, weight: 800, align: 'center', color: th.text }); plot.label(ctx, ran ? `exit ${it[1]}` : 'skipped', x, 220, { size: 15, weight: 700, align: 'center', color: col }); });
        plot.label(ctx, '&& runs the next command only after success · || only after failure · equal precedence, left to right', 500, 320, { size: 14, align: 'center', color: th.muted });
        plot.label(ctx, `$? = ${fr.a.status}`, 500, 370, { size: 20, mono: true, weight: 800, align: 'center', color: fr.a.status ? RED : GREEN });
      } else if (fr.panel === 'pf') { [['grep DELETE access.log', fr.nf.stages[0].status, 140], ['wc -l', fr.nf.stages[1].status, 520]].forEach(([n, st, x]) => { ctx.fillStyle = VCS.rgba(st ? RED : GREEN, 0.18); ctx.fillRect(x, 110, 300, 80); ctx.strokeStyle = st ? RED : GREEN; ctx.lineWidth = 2.5; ctx.strokeRect(x, 110, 300, 80); plot.label(ctx, n, x + 150, 145, { size: 17, mono: true, weight: 800, align: 'center', color: th.text }); plot.label(ctx, `exit ${st}`, x + 150, 172, { size: 14, weight: 700, align: 'center', color: st ? RED : GREEN }); });
        plot.label(ctx, '|', 480, 160, { size: 30, weight: 800, align: 'center', color: th.muted });
        plot.label(ctx, `default: $? = ${fr.nf.status} (last command) — the failure is hidden`, 500, 270, { size: 17, weight: 800, align: 'center', color: AMBER });
        plot.label(ctx, `set -o pipefail: $? = ${fr.nfp.status} (rightmost failure)`, 500, 315, { size: 17, weight: 800, align: 'center', color: RED });
        plot.label(ctx, `stdout: ${fr.nf.out[0]}`, 500, 370, { size: 15, mono: true, align: 'center', color: th.muted });
      } else if (fr.panel === 'glob') { plot.label(ctx, `$ ls ${fr.g}`, 40, 50, { size: 20, mono: true, weight: 800, color: PURPLE });
        P.FILES.slice().sort(P.cLess).forEach((n, j) => { const x = 40 + (j % 4) * 235, y = 100 + Math.floor(j / 4) * 90, hit = fr.m.includes(n), dot = n[0] === '.'; ctx.fillStyle = hit ? VCS.rgba(GREEN, 0.22) : th.surface; ctx.fillRect(x, y, 215, 60); ctx.lineWidth = hit ? 3 : 1.5; ctx.strokeStyle = hit ? GREEN : th.grid; ctx.strokeRect(x, y, 215, 60); plot.label(ctx, n, x + 107, y + 36, { size: 15, mono: true, weight: hit ? 800 : 400, align: 'center', color: hit ? th.text : dot ? AMBER : th.muted }); });
        plot.label(ctx, 'green = matched · amber names are hidden dotfiles', 500, 400, { size: 13, align: 'center', color: th.muted });
      } else if (fr.panel === 'perm') { const m = fr.kind ? null : fr.m, rows = fr.kind ? [['new file', P.umask(fr.m, false)], ['new directory', P.umask(fr.m, true)]] : [['mode', m]];
        if (fr.kind) plot.label(ctx, `umask ${P.oct(fr.m)} removes ${P.permStr(fr.m)} from 666 (files) and 777 (directories)`, 500, 50, { size: 16, weight: 800, align: 'center', color: PURPLE });
        rows.forEach(([n, v], r) => { const y = (fr.kind ? 110 : 140) + r * 150, s = P.permStr(v);
          plot.label(ctx, n, 150, y + 45, { size: 16, weight: 800, align: 'right', color: th.text });
          ['user', 'group', 'other'].forEach((g, gi) => { plot.label(ctx, g, 200 + gi * 250 + 105, y - 10, { size: 13, weight: 700, align: 'center', color: th.muted });
            [4, 2, 1].forEach((b, bi) => { const on = s[gi * 3 + bi] !== '-', x = 200 + gi * 250 + bi * 72; ctx.fillStyle = on ? VCS.rgba([GREEN, BLUE, AMBER][bi], 0.3) : th.surface; ctx.fillRect(x, y, 64, 64); ctx.strokeStyle = on ? [GREEN, BLUE, AMBER][bi] : th.grid; ctx.lineWidth = 2; ctx.strokeRect(x, y, 64, 64); plot.label(ctx, on ? 'rwx'[bi] : '-', x + 32, y + 32, { size: 22, mono: true, weight: 800, align: 'center', color: th.text }); plot.label(ctx, String(b), x + 32, y + 54, { size: 11, align: 'center', color: th.muted }); });
            plot.label(ctx, '= ' + ((v >> (6 - gi * 3)) & 7), 200 + gi * 250 + 105, y + 92, { size: 15, mono: true, weight: 800, align: 'center', color: th.text }); }); });
      }
      head.innerHTML = `<span class="ht-pill">${['INPUT', 'PIPELINE', 'EXIT STATUS', 'GLOBS', 'CHMOD', 'UMASK'][fr.s]}</span><span class="ht-pill b">status ${STATUSES[si]}</span>`;
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'HTTP status', 0, 2, 1, si, v => { si = Math.round(v); kit.setFrames(build(), true); }, v => STATUSES[Math.round(v)]);
    return { frames: build(), render };
  });
})();
