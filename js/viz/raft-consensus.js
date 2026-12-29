/* VisualCS simulation — Raft: five servers through an election, replication and commitment, a leader crash, a partition that strands a minority leader and the heal that repairs its log; server roles and terms on the left, every server’s log coloured by term with committed entries outlined on the right (slider: election-timeout seed), from VCS.sdb */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('raft-consensus', function (kit) {
    const B = VCS.sdb, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = plot.canvas(kit.stage, 1000, 440, 'Raft: elections, replication, commitment and partitions');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', BLUE = '#2563eb', PURPLE = '#7c3aed', GREY = '#94a3b8';
    const TERM = ['#64748b', '#2563eb', '#7c3aed', '#16a34a', '#d97706', '#db2777', '#0891b2'];
    let SEED = 1;
    const phase = e => e.t < 400 ? 0 : e.t < 700 ? (e.kind === 'client' ? 1 : 2) : e.t < 1600 ? 3 : e.t < 2600 ? 4 : 5;
    const EXPL = ['Randomised timeouts pick one candidate; a majority of votes makes it leader.', 'The leader appends commands and ships them with AppendEntries.', 'Stored on a majority → committed → applied.', 'A crashed leader is replaced; the new one must already hold every committed entry.', 'A minority cannot elect or commit; the majority carries on.', 'Higher term → step down; conflicting uncommitted entries are replaced.'];
    function build() {
      const r = B.raft({ seed: SEED, script: B.SCRIPT }), f = [];
      r.ev.forEach(e => f.push({ s: phase(e), e, t: `${e.t} ms — ${e.text}`, x: EXPL[phase(e)] }));
      const N = r.nodes, same = N.every(s => JSON.stringify(s.log) === JSON.stringify(N[0].log));
      f.push({ s: 5, e: { t: 3000, kind: 'final', snap: N.map(s => ({ id: s.id, term: s.term, state: s.state, up: s.up, commit: s.commit, log: s.log.slice(1) })), group: null }, t: `3000 ms — all five logs ${same ? 'identical' : 'differ'}; x=9 was ${r.commits.some(c => c[4] === 'x=9') ? 'committed' : 'never committed'}; every committed entry survived`, x: EXPL[5], end: true });
      return f;
    }
    function render(i, fr) {
      cv.clear(); const ctx = cv.ctx, th = plot.theme(), e = fr.e, S = e.snap, cx = 170, cy = 225, R = 135;
      const pos = S.map((s, k) => [cx + R * Math.sin(k * 2 * Math.PI / 5), cy - R * Math.cos(k * 2 * Math.PI / 5)]);
      if (e.group) S.forEach((s, k) => { if (e.group[k] === 1) { ctx.strokeStyle = RED; ctx.setLineDash([5, 4]); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(pos[k][0], pos[k][1], 50, 0, 2 * Math.PI); ctx.stroke(); ctx.setLineDash([]); } });
      if (e.group) plot.label(ctx, 'red rings: cut-off minority', cx, 420, { size: 12, weight: 700, align: 'center', color: RED });
      S.forEach((s, k) => {
        const [x, y] = pos[k], c = !s.up ? GREY : s.state === 'leader' ? GREEN : s.state === 'candidate' ? AMBER : BLUE;
        ctx.beginPath(); ctx.arc(x, y, 40, 0, 2 * Math.PI); ctx.fillStyle = c; ctx.fill();
        plot.label(ctx, `S${k + 1}`, x, y - 8, { size: 16, weight: 800, align: 'center', color: '#ffffff' });
        plot.label(ctx, s.up ? `term ${s.term}` : 'down', x, y + 9, { size: 11, weight: 700, align: 'center', color: '#ffffff' });
        plot.label(ctx, s.up ? s.state : 'crashed', x, y + 24, { size: 10, weight: 700, align: 'center', color: '#ffffff' });
      });
      const X0 = 380, CW = 66, RH = 66, Y0 = 70;
      plot.label(ctx, 'log index →', X0, 34, { size: 12, weight: 700, color: th.muted });
      for (let j = 1; j <= 9; j++) plot.label(ctx, String(j), X0 + (j - 1) * CW + CW / 2, 56, { size: 12, mono: true, align: 'center', color: th.muted });
      S.forEach((s, k) => {
        const y = Y0 + k * RH;
        plot.label(ctx, `S${k + 1}`, X0 - 14, y + 30, { size: 13, weight: 800, align: 'right', color: s.up ? th.text : GREY });
        s.log.slice(0, 9).forEach((en, j) => {
          const x = X0 + j * CW, c = TERM[en.term % TERM.length], com = j + 1 <= s.commit;
          ctx.fillStyle = VCS.rgba(c, s.up ? 0.3 : 0.12); ctx.fillRect(x + 3, y + 6, CW - 6, RH - 16);
          ctx.strokeStyle = c; ctx.lineWidth = com ? 3 : 1.2; ctx.setLineDash(com ? [] : [4, 3]); ctx.strokeRect(x + 3, y + 6, CW - 6, RH - 16); ctx.setLineDash([]);
          plot.label(ctx, en.cmd === 'no-op' ? 'no-op' : en.cmd, x + CW / 2, y + 30, { size: en.cmd === 'no-op' ? 11 : 13, mono: true, weight: 700, align: 'center', color: th.text });
          plot.label(ctx, `t${en.term}`, x + CW / 2, y + 46, { size: 10, align: 'center', color: th.muted });
        });
      });
      plot.label(ctx, 'solid border = committed · dashed = not yet committed · colour = term', X0, 420, { size: 12, color: th.muted });
      const L = S.filter(s => s.up && s.state === 'leader').sort((a, b) => b.term - a.term)[0];
      head.innerHTML = `<span class="ht-pill">${e.kind.toUpperCase()}</span><span class="ht-pill b">t = ${e.t} ms</span>${L ? `<span class="ht-pill g">leader S${L.id + 1} · term ${L.term}</span>` : '<span class="ht-pill r">no leader</span>'}`;
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'election-timeout random seed', 1, 9, 1, SEED, v => { SEED = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
