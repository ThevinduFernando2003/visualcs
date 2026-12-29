/* VisualCS simulation — Isolation levels and MVCC: dirty read, non-repeatable read, lost update and write skew schedules run on a two-transaction timeline under a chosen level (slider: read uncommitted, read committed, snapshot isolation, serializable), xmin/xmax version visibility for two snapshots, and the full anomaly matrix, from VCS.db */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('mvcc-isolation', function (kit) {
    const B = VCS.db, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = plot.canvas(kit.stage, 1000, 440, 'Concurrent transactions under an isolation level');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', BLUE = '#2563eb', PURPLE = '#7c3aed';
    const NAME = { RU: 'read uncommitted', RC: 'read committed', SI: 'snapshot isolation', SER: 'serializable (SSI)' };
    let LV = 1;
    const KEYS = ['dirty', 'nonrep', 'lost', 'skew'];
    function verdict(key, r) {
      const reads = r.log.filter(e => /^read/.test(e[1])).map(e => e[2]);
      if (key === 'dirty') return reads[0] === '50' ? [true, 'T2 read 50, a value that was rolled back'] : [false, `T2 read ${reads[0]}, the committed value`];
      if (key === 'nonrep') return reads[0] !== reads[1] ? [true, `T1 read ${reads[0]} then ${reads[1]}`] : [false, `T1 read ${reads[0]} both times`];
      if (key === 'lost') return r.final.x === 120 ? [true, 'final x = 120: T1’s +10 was lost'] : [false, `final x = ${r.final.x}: T2 aborted, retry would give 130`];
      return r.final.d1 + r.final.d2 === 0 ? [true, 'on call = 0: invariant broken'] : [false, `on call = ${r.final.d1 + r.final.d2}: T2 aborted`];
    }
    function build() {
      const L = B.LEVELS[LV], f = [];
      KEYS.forEach((k, s) => { const sc = B.SCEN[k], r = B.runSchedule(L, sc.ops, sc.init), v = verdict(k, r); f.push({ s, kind: 'sched', key: k, r, v, t: `${sc.title} under ${NAME[L]}: ${v[0] ? 'ANOMALY' : 'prevented'} (${v[1]})`, x: sc.title }); });
      f.push({ s: 4, kind: 'vis', t: 'version 1 (xmin 90, xmax 105) · version 2 (xmin 105): snapshot with 105 active → 100; after 105 commits → 80', x: 'Visibility from xmin, xmax and the snapshot.' });
      f.push({ s: 5, kind: 'matrix', m: B.anomalyMatrix(), t: 'anomalies allowed: RU 4, RC 3, SI 1 (write skew), SER 0', x: 'Each level removes more anomalies.', end: true });
      return f;
    }
    function render(i, fr) {
      cv.clear(); const ctx = cv.ctx, th = plot.theme(), L = B.LEVELS[LV];
      if (fr.kind === 'sched') {
        const log = fr.r.log, n = log.length, x0 = 40, dx = Math.min(118, 900 / n);
        plot.label(ctx, `${B.SCEN[fr.key].title} · initial ${Object.entries(B.SCEN[fr.key].init).map(([k, v]) => `${k} = ${v}`).join(', ')}`, x0, 34, { size: 15, weight: 800, color: th.text });
        ['T1', 'T2'].forEach((t, k) => { const y = 110 + k * 120; plot.label(ctx, t, x0, y + 5, { size: 18, weight: 800, color: k ? PURPLE : BLUE }); plot.line(ctx, [[x0 + 40, y], [x0 + 40 + n * dx, y]], VCS.rgba(th.muted, 0.6), 2); });
        log.forEach(([t, op, note], j) => {
          const y = t === 'T1' ? 110 : 230, x = x0 + 60 + j * dx, bad = /ABORT|ROLLBACK/.test(op), ok = op === 'COMMIT', c = bad ? RED : ok ? GREEN : /^read/.test(op) ? AMBER : t === 'T1' ? BLUE : PURPLE;
          ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fillStyle = c; ctx.fill();
          plot.label(ctx, op.replace('COMMIT → ABORT', 'ABORT'), x, y - 18, { size: 12, weight: 800, align: 'center', color: c });
          if (note && !/new versions|uncommitted/.test(note)) plot.label(ctx, note.length > 18 ? note.slice(0, 17) + '…' : note, x, y + 28, { size: 12, mono: true, align: 'center', color: th.text });
        });
        const ab = log.find(e => /ABORT/.test(e[1]));
        if (ab) plot.label(ctx, `${ab[0]} aborted: ${ab[2]}`, 500, 320, { size: 14, weight: 800, align: 'center', color: RED });
        plot.label(ctx, fr.v[1], 500, 360, { size: 17, weight: 800, align: 'center', color: fr.v[0] ? RED : GREEN });
        plot.label(ctx, `final: ${Object.entries(fr.r.final).map(([k, v]) => `${k} = ${v}`).join(', ')}`, 500, 395, { size: 14, mono: true, align: 'center', color: th.muted });
        head.innerHTML = `<span class="ht-pill">${NAME[L].toUpperCase()}</span><span class="ht-pill ${fr.v[0] ? 'r' : 'g'}">${fr.v[0] ? 'anomaly' : 'prevented'}</span>`;
      } else if (fr.kind === 'vis') {
        const T = B.TUPLES;
        T.forEach((v, k) => { const x = 60 + k * 270, y = 70; ctx.fillStyle = VCS.rgba(k ? GREEN : th.muted, 0.18); ctx.fillRect(x, y, 230, 90); ctx.strokeStyle = k ? GREEN : th.muted; ctx.lineWidth = 2; ctx.strokeRect(x, y, 230, 90); plot.label(ctx, `version ${k + 1}: val ${v.val}`, x + 115, y + 32, { size: 16, weight: 800, align: 'center', color: th.text }); plot.label(ctx, `xmin ${v.xmin} · xmax ${v.xmax == null ? '—' : v.xmax}`, x + 115, y + 64, { size: 14, mono: true, align: 'center', color: th.text }); });
        plot.arrow(ctx, 290, 115, 330, 115, th.muted, { w: 2 });
        [['Snapshot A: 90 committed, 105 in progress', { xmax: 106, active: [105], committed: [90] }, BLUE], ['Snapshot B: 90 and 105 committed', { xmax: 107, active: [], committed: [90, 105] }, PURPLE]].forEach(([n, s, c], k) => { const y = 230 + k * 90, v = B.visibleVersion(T, s); plot.label(ctx, n, 60, y, { size: 15, weight: 800, color: c }); plot.label(ctx, `→ sees version ${T.indexOf(v) + 1}, val ${v.val}`, 60, y + 30, { size: 15, mono: true, weight: 700, color: th.text }); });
        plot.label(ctx, 'visible ⇔ creator committed in snapshot ∧ deleter not committed in snapshot', 640, 260, { size: 13, color: th.muted });
        head.innerHTML = '<span class="ht-pill">MVCC VERSIONS</span>';
      } else {
        const m = fr.m, cols = ['dirty read', 'non-repeatable', 'lost update', 'write skew'];
        cols.forEach((c, k) => plot.label(ctx, c, 380 + k * 150, 50, { size: 13, weight: 800, align: 'center', color: th.muted }));
        B.LEVELS.forEach((Lv, j) => { const y = 100 + j * 70; if (j === LV) { ctx.fillStyle = VCS.rgba(BLUE, 0.1); ctx.fillRect(30, y - 30, 930, 50); } plot.label(ctx, NAME[Lv], 40, y, { size: 16, weight: 800, color: th.text }); KEYS.forEach((k, q) => { const a = m[Lv][k], x = 380 + q * 150; ctx.beginPath(); ctx.arc(x, y - 6, 14, 0, Math.PI * 2); ctx.fillStyle = a ? RED : GREEN; ctx.fill(); plot.label(ctx, a ? '✗' : '✓', x, y, { size: 15, weight: 800, align: 'center', color: '#ffffff' }); }); });
        plot.label(ctx, 'red = anomaly happened in the schedule · green = prevented', 500, 400, { size: 13, align: 'center', color: th.muted });
        head.innerHTML = '<span class="ht-pill">ANOMALY MATRIX</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'isolation level', 0, 3, 1, LV, v => { LV = Math.round(v); kit.setFrames(build(), true); }, v => NAME[B.LEVELS[Math.round(v)]]);
    return { frames: build(), render };
  });
})();
