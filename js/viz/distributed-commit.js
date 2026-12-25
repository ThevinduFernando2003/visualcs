/* VisualCS simulation — distributed transactions: ACID, a write-ahead log, the lost update as two timelines (serial vs interleaved), precedence graphs with and without a cycle, two-phase locking phases, and two-phase commit message by message with a voter that aborts and a coordinator crash that blocks READY participants (sliders: participants, aborting participant), from VCS.ds */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('distributed-commit', function (kit) {
    const D = VCS.ds, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Distributed transactions and two-phase commit');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    let n = 3, ab = 0;
    function build() {
      const f = [], votes = Array.from({ length: n }, (_, k) => k + 1 === ab ? 'abort' : 'commit'), P = D.twoPC(votes), lu = D.lostUpdate();
      f.push({ s: 0, kind: 'acid', t: 'ACID: Atomic (all or nothing), Consistent (invariants hold), Isolated (as if serial), Durable (survives crashes)', x: 'A coordinator issues each transaction a TID: openTransaction, closeTransaction, abortTransaction.' });
      f.push({ s: 1, kind: 'wal', t: 'Write-ahead log: before changing x and y in place, log (T, object, old, new). Abort replays the old values backwards', x: 'The alternative, a private workspace, copies blocks and installs them at commit.' });
      f.push({ s: 2, kind: 'lost', mode: 'serial', lu, t: `Serial: T reads B = 200, writes 220, takes 20 from A; then U reads 220, writes ${lu.serial.B}, takes 22 from C`, x: 'Final A = 80, B = 242, C = 278: money is conserved.' });
      f.push({ s: 2, kind: 'lost', mode: 'bad', lu, t: `Interleaved: T and U both read B = 200; T writes 220, U writes 220. B = ${lu.bad.B}: T’s increase is lost (${lu.lost} below serial)`, x: 'A lost update: U computed from a stale value.' });
      [['bad', D.SCHED_BAD], ['ok', D.SCHED_OK]].forEach(([k, s]) => { const g = D.serialisable(s); f.push({ s: 3, kind: 'graph', sched: s, g, t: `${k === 'bad' ? 'Schedule' : 'Another schedule'} ${s.map(o => `${o[0]}:${o[1]}(${o[2]})`).join(' ')} → edges ${g.edges.map(e => e.join('→')).join(', ')}: ${g.ok ? 'acyclic, serially equivalent to ' + g.order.join(', ') : 'cycle, not serially equivalent'}`, x: 'Conflicting ops: same object, at least one write.' }); });
      f.push({ s: 3, kind: 'twopl', t: 'Two-phase locking: a growing phase (acquire only) then a shrinking phase (release only). Strict 2PL releases everything at commit', x: 'With 2PL, U waits for T’s lock on B and the lost update cannot happen.' });
      ['req', 'vote', 'dec', 'ack'].forEach((ph, k) => f.push({ s: 4, kind: 'twopc', ph, votes, P, t: [`Phase 1: coordinator sends VOTE_REQUEST to ${n} participants`, `Votes: ${votes.map((v, i) => `P${i + 1} ${v === 'commit' ? 'VOTE_COMMIT (READY)' : 'VOTE_ABORT'}`).join(', ')}`, `Phase 2: ${P.decision} to all participants`, `Participants ${P.decision === 'GLOBAL_COMMIT' ? 'commit' : 'abort'} and acknowledge: ${P.msgs} messages in total (4n)`][k], x: k === 1 ? 'A participant that votes commit has saved its work durably and may no longer abort on its own.' : 'Commit only if every participant voted commit.' }));
      const B = D.twoPC(Array(n).fill('commit'), 'coordinator-after-votes');
      f.push({ s: 5, kind: 'twopc', ph: 'crash', votes: Array(n).fill('commit'), P: B, t: `The coordinator crashes after all ${n} votes arrive. Each participant is READY and asks its peers: all READY → ${D.readyAction('READY')}`, x: 'They cannot commit (maybe it decided abort) or abort (maybe it decided commit): 2PC blocks.', end: true });
      return f;
    }
    const box = (ctx, th, x, y, w, h, c, t, s) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.13); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h); ctx.restore(); plot.label(ctx, t, x + w / 2, y + h / 2 + (s ? -3 : 5), { size: 13, weight: 800, align: 'center', color: th.text }); if (s) plot.label(ctx, s, x + w / 2, y + h / 2 + 16, { size: 11, align: 'center', color: th.muted }); };
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'acid') {
        [['Atomic', 'all or nothing', BLUE], ['Consistent', 'invariants hold', GREEN], ['Isolated', 'as if serial', PURPLE], ['Durable', 'survives crashes', AMBER]].forEach(([t, s, c], k) => box(ctx, th, 40 + k * 240, 140, 210, 120, c, t, s));
        head.innerHTML = '<span class="ht-pill">ACID</span><span class="ht-pill b">coordinator, TID</span><span class="ht-pill g">crash failures</span>';
      } else if (fr.kind === 'wal') {
        const rows = [['step', 'log record', 'data'], ['1', 'T1: x = 0 / 1', 'x = 1'], ['2', 'T1: y = 0 / 2', 'y = 2'], ['3', 'T1: x = 1 / 4', 'x = 4'], ['abort', 'undo 3, 2, 1', 'x = 0, y = 0']];
        plot.table(ctx, 200, 60, rows, { colW: [100, 260, 200], rowH: 50, head: true, size: 14, fill: (r) => r === 4 ? VCS.rgba(RED, 0.12) : null });
        plot.label(ctx, 'log first, then change the data; commit writes a COMMIT record', 500, 360, { size: 13, align: 'center', color: th.muted });
        head.innerHTML = '<span class="ht-pill">WRITE-AHEAD LOG</span><span class="ht-pill b">old / new</span><span class="ht-pill g">undo on abort</span>';
      } else if (fr.kind === 'lost') {
        const ops = fr.mode === 'serial' ? [['T', 'read B = 200'], ['T', 'write B = 220'], ['T', 'write A = 80'], ['U', 'read B = 220'], ['U', 'write B = 242'], ['U', 'write C = 278']] : [['T', 'read B = 200'], ['U', 'read B = 200'], ['T', 'write B = 220'], ['U', 'write B = 220'], ['T', 'write A = 80'], ['U', 'write C = 280']];
        plot.label(ctx, 'T', 300, 40, { size: 18, weight: 800, align: 'center', color: BLUE }); plot.label(ctx, 'U', 700, 40, { size: 18, weight: 800, align: 'center', color: PURPLE });
        ops.forEach(([t, o], k) => { const x = t === 'T' ? 300 : 700, y = 70 + k * 50, bad = fr.mode === 'bad' && k === 3; box(ctx, th, x - 120, y, 240, 40, bad ? RED : t === 'T' ? BLUE : PURPLE, o); });
        const fin = fr.mode === 'serial' ? fr.lu.serial : fr.lu.bad;
        plot.label(ctx, `final A = ${fin.A}, B = ${fin.B}, C = ${fin.C}`, 500, 405, { size: 15, weight: 800, align: 'center', color: fr.mode === 'serial' ? GREEN : RED });
        head.innerHTML = `<span class="ht-pill">LOST UPDATE</span><span class="ht-pill b">${fr.mode === 'serial' ? 'serial' : 'interleaved'}</span><span class="ht-pill g">B = ${fin.B}</span>`;
      } else if (fr.kind === 'graph') {
        fr.sched.forEach((o, k) => plot.label(ctx, `${k + 1}. ${o[0]} ${o[1] === 'r' ? 'read' : 'write'} ${o[2]}`, 60, 60 + k * 36, { size: 13, weight: 700, color: o[0] === 'T' ? BLUE : PURPLE }));
        const pos = { T: [560, 210], U: [840, 210] };
        Object.entries(pos).forEach(([t, [x, y]]) => { plot.circle(ctx, x, y, 40, t === 'T' ? BLUE : PURPLE, { fill: VCS.rgba(t === 'T' ? BLUE : PURPLE, 0.2), lw: 3 }); plot.label(ctx, t, x, y + 7, { size: 20, weight: 800, align: 'center', color: th.text }); });
        fr.g.edges.forEach(([a, b]) => { const off = a === 'T' ? -26 : 26; plot.arrow(ctx, pos[a][0] + (a === 'T' ? 42 : -42), pos[a][1] + off, pos[b][0] + (b === 'T' ? 42 : -42), pos[b][1] + off, fr.g.ok ? GREEN : RED, { w: 3 }); });
        plot.label(ctx, fr.g.ok ? `acyclic → equivalent to ${fr.g.order.join(' then ')}` : 'cycle → not serially equivalent', 700, 330, { size: 15, weight: 800, align: 'center', color: fr.g.ok ? GREEN : RED });
        head.innerHTML = `<span class="ht-pill">PRECEDENCE GRAPH</span><span class="ht-pill b">${fr.g.edges.length} edges</span><span class="ht-pill g">${fr.g.ok ? 'serializable' : 'cycle'}</span>`;
      } else if (fr.kind === 'twopl') {
        const X = t => 100 + t * 80, Y = l => 330 - l * 70;
        plot.line(ctx, [[100, 330], [920, 330]], th.axis, 1.5); plot.line(ctx, [[100, 330], [100, 40]], th.axis, 1.5);
        plot.line(ctx, [[X(0), Y(0)], [X(1), Y(1)], [X(3), Y(2)], [X(4), Y(3)], [X(6), Y(3)], [X(7), Y(2)], [X(8), Y(1)], [X(10), Y(0)]], BLUE, 3);
        plot.line(ctx, [[X(4), 40], [X(4), 330]], AMBER, 2, [6, 4]); plot.line(ctx, [[X(6), 40], [X(6), 330]], AMBER, 2, [6, 4]);
        plot.label(ctx, 'growing phase', X(2), 60, { size: 14, weight: 800, align: 'center', color: GREEN }); plot.label(ctx, 'lock point', X(5), 60, { size: 13, weight: 800, align: 'center', color: AMBER }); plot.label(ctx, 'shrinking phase', X(8), 60, { size: 14, weight: 800, align: 'center', color: RED });
        plot.label(ctx, 'locks held', 110, 34, { size: 12, color: th.muted }); plot.label(ctx, 'time', 910, 352, { size: 12, align: 'right', color: th.muted });
        plot.label(ctx, 'strict 2PL: drop straight to 0 at commit', X(7), 390, { size: 12, align: 'center', color: th.muted });
        head.innerHTML = '<span class="ht-pill">2PL</span><span class="ht-pill b">grow then shrink</span><span class="ht-pill g">serially equivalent</span>';
      } else if (fr.kind === 'twopc') {
        const k = fr.votes.length, X = j => 500 + (j - (k - 1) / 2) * Math.min(160, 820 / k), co = [500, 70];
        const crashed = fr.ph === 'crash';
        box(ctx, th, 410, 40, 180, 60, crashed ? RED : PURPLE, crashed ? 'coordinator ✗' : 'coordinator', crashed ? 'crashed' : fr.ph === 'req' || fr.ph === 'vote' ? 'WAIT' : fr.P.decision.replace('GLOBAL_', ''));
        fr.votes.forEach((v, j) => { const x = X(j), st = fr.ph === 'req' ? 'INIT' : fr.ph === 'vote' || crashed ? (v === 'commit' ? 'READY' : 'ABORT') : fr.P.decision === 'GLOBAL_COMMIT' ? 'COMMIT' : 'ABORT'; const c = st === 'READY' ? AMBER : st === 'COMMIT' ? GREEN : st === 'ABORT' ? RED : SLATE; box(ctx, th, x - 65, 300, 130, 60, c, `P${j + 1}`, st);
          if (fr.ph === 'req') plot.arrow(ctx, co[0], 102, x, 296, AMBER, { w: 2, label: j === 0 ? 'VOTE_REQUEST' : '' });
          if (fr.ph === 'vote') plot.arrow(ctx, x, 296, co[0] + (x - 500) * 0.2, 104, v === 'commit' ? GREEN : RED, { w: 2, label: v === 'commit' ? 'COMMIT' : 'ABORT' });
          if (fr.ph === 'dec') plot.arrow(ctx, co[0], 102, x, 296, fr.P.decision === 'GLOBAL_COMMIT' ? GREEN : RED, { w: 2, label: j === 0 ? fr.P.decision : '' });
          if (fr.ph === 'ack') plot.arrow(ctx, x, 296, co[0] + (x - 500) * 0.2, 104, SLATE, { w: 2, label: j === 0 ? 'ACK' : '' });
          if (crashed && j < k - 1) plot.arrow(ctx, x + 66, 340, X(j + 1) - 66, 340, AMBER, { w: 2, label: 'state?' }); });
        if (crashed) plot.label(ctx, 'all READY → nobody can decide → block until the coordinator recovers', 500, 400, { size: 14, weight: 800, align: 'center', color: RED });
        head.innerHTML = `<span class="ht-pill">2PC</span><span class="ht-pill b">${crashed ? 'coordinator crash' : 'phase ' + (fr.ph === 'req' || fr.ph === 'vote' ? 1 : 2)}</span><span class="ht-pill g">${crashed ? 'blocked' : fr.P.decision}</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'participants n', 2, 6, 1, n, v => { n = Math.round(v); if (ab > n) ab = 0; kit.setFrames(build(), true); }, v => `${Math.round(v)}`);
    kit.slider(ctrl, 'votes abort (0 = none)', 0, 6, 1, ab, v => { ab = Math.round(v); kit.setFrames(build(), true); }, v => Math.round(v) ? `P${Math.round(v)}` : 'none');
    return { frames: build(), render };
  });
})();
