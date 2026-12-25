/* VisualCS simulation — CAP and quorums: the CAP triangle, a 3 | 2 partition with CP and AP answers to a bank withdrawal, split brain vs majority, consistency models on a timeline, PACELC, and quorum overlap with read and write sets drawn on N replicas plus stale-read probability (sliders: N, R, W), from VCS.ds */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('cap-quorums', function (kit) {
    const D = VCS.ds, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'CAP and quorums');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    let N = 5, R = 3, W = 3;
    function build() {
      const f = [], q = D.quorum(N, R, W), st = D.stale(N, R, W);
      f.push({ s: 0, kind: 'tri', t: 'CAP: Consistency, Availability, Partition tolerance. Partitions will happen, so during one you keep C (CP) or A (AP)', x: 'Gilbert and Lynch proved it in 2002.' });
      f.push({ s: 0, kind: 'part', mode: 'cp', t: 'Bank, 5 replicas split 3 | 2. CP: the 3-node side (majority) accepts the withdrawal; the 2-node side refuses until the partition heals', x: 'Balance stays correct; some customers wait.' });
      f.push({ s: 0, kind: 'part', mode: 'ap', t: 'AP: both sides answer. The customer withdraws 1000 on each side from a 1000 balance: −1000 after merging', x: 'Fine for shopping carts, fatal for money.' });
      f.push({ s: 1, kind: 'part', mode: 'split', t: 'Split brain: both sides elect a leader and accept writes. A majority rule allows only the side with more than N/2 nodes to act', x: 'Only one side can hold a majority, so at most one leader.' });
      f.push({ s: 2, kind: 'models', t: 'Write x = 5 at t1. Strong: every later read returns 5. Eventual: reads may return the old 3 until replicas converge. Weak: no promise', x: 'Eventual consistency only promises convergence once updates stop.' });
      f.push({ s: 3, kind: 'pacelc', t: 'PACELC: if Partition, Availability or Consistency; Else, Latency or Consistency', x: 'Waiting for more replicas costs time on every request, even with no failure.' });
      const rng = VCS.rng(N * 100 + R * 10 + W), pick = k => { const a = Array.from({ length: N }, (_, i) => i); for (let i = N - 1; i > 0; i--) { const j = Math.floor(rng.next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, k); };
      const ws = pick(W), rs = q.readWrite ? pick(R) : (() => { const out = Array.from({ length: N }, (_, i) => i).filter(i => !ws.includes(i)); return out.slice(0, R).concat(ws.slice(0, Math.max(0, R - out.length))); })();
      f.push({ s: 4, kind: 'quorum', ws, rs, q, t: `N = ${N}, R = ${R}, W = ${W}: R + W = ${R + W} ${q.readWrite ? '>' : '≤'} ${N} (${q.readWrite ? 'reads overlap writes' : 'a read can miss the write'}); W ${q.writeWrite ? '>' : '≤'} N/2 (${q.writeWrite ? 'writes overlap' : 'two writes can be disjoint'})`, x: q.ok ? 'Valid quorum: every read sees at least one up-to-date copy.' : 'Invalid: shown with a read quorum chosen to miss the write where possible.' });
      f.push({ s: 5, kind: 'stale', st, t: `Random read of ${R} after a write to ${W} of ${N}: P(miss) = C(${N - W}, ${R}) / C(${N}, ${R}) = ${st}. Write available at p = 0.95: ${D.atLeast(0.95, N, W)}`, x: 'Larger W: fewer stale reads but lower write availability.', end: true });
      return f;
    }
    const node = (ctx, th, x, y, c, t, fill) => { plot.circle(ctx, x, y, 24, c, { fill: VCS.rgba(c, fill || 0.2), lw: 2 }); plot.label(ctx, t, x, y + 5, { size: 12, weight: 800, align: 'center', color: th.text }); };
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'tri') {
        const P = { C: [500, 60], A: [250, 360], P: [750, 360] };
        plot.line(ctx, [P.C, P.A, P.P, P.C], SLATE, 3);
        [['C', 'Consistency', BLUE], ['A', 'Availability', AMBER], ['P', 'Partition tolerance', PURPLE]].forEach(([k, t, c]) => { node(ctx, th, P[k][0], P[k][1], c, k); plot.label(ctx, t, P[k][0], P[k][1] + (k === 'C' ? -34 : 50), { size: 14, weight: 800, align: 'center', color: c }); });
        plot.label(ctx, 'CP: etcd, HBase', 330, 200, { size: 13, weight: 700, align: 'right', color: th.text }); plot.label(ctx, 'AP: Cassandra, DynamoDB', 670, 200, { size: 13, weight: 700, color: th.text });
        head.innerHTML = '<span class="ht-pill">CAP</span><span class="ht-pill b">choose under partition</span><span class="ht-pill g">CP or AP</span>';
      } else if (fr.kind === 'part') {
        const L = [[150, 120], [280, 220], [150, 320]], Rr = [[750, 150], [850, 290]];
        ctx.save(); ctx.strokeStyle = RED; ctx.lineWidth = 4; ctx.setLineDash([12, 8]); ctx.beginPath(); ctx.moveTo(500, 30); ctx.lineTo(500, 400); ctx.stroke(); ctx.restore();
        plot.label(ctx, 'partition', 510, 40, { size: 12, weight: 800, color: RED });
        const lc = fr.mode === 'split' ? AMBER : GREEN, rc = fr.mode === 'cp' ? SLATE : fr.mode === 'split' ? AMBER : GREEN;
        L.forEach(([x, y], k) => node(ctx, th, x, y, lc, `R${k + 1}`)); Rr.forEach(([x, y], k) => node(ctx, th, x, y, rc, `R${k + 4}`));
        if (fr.mode === 'cp') { plot.label(ctx, '3 > 2.5: accepts withdraw(1000) ✓', 240, 390, { size: 13, weight: 800, align: 'center', color: GREEN }); plot.label(ctx, 'no majority: “try again later” ✗', 790, 390, { size: 13, weight: 800, align: 'center', color: SLATE }); }
        if (fr.mode === 'ap') { plot.label(ctx, 'withdraw 1000 ✓ → balance 0', 240, 390, { size: 13, weight: 800, align: 'center', color: GREEN }); plot.label(ctx, 'withdraw 1000 ✓ → balance 0', 790, 390, { size: 13, weight: 800, align: 'center', color: GREEN }); plot.label(ctx, 'after healing: −1000 (inconsistent)', 500, 215, { size: 14, weight: 800, align: 'center', color: RED }); }
        if (fr.mode === 'split') { plot.label(ctx, 'leader A', 150, 80, { size: 13, weight: 800, align: 'center', color: AMBER }); plot.label(ctx, 'leader B', 750, 110, { size: 13, weight: 800, align: 'center', color: AMBER }); plot.label(ctx, 'majority rule: only the 3 side may elect (3 > 5/2)', 500, 390, { size: 13, weight: 800, align: 'center', color: th.text }); }
        head.innerHTML = `<span class="ht-pill">${fr.mode === 'split' ? 'SPLIT BRAIN' : fr.mode.toUpperCase()}</span><span class="ht-pill b">3 | 2</span><span class="ht-pill g">${fr.mode === 'cp' ? 'consistent' : fr.mode === 'ap' ? 'available' : 'two leaders'}</span>`;
      } else if (fr.kind === 'models') {
        const rows = [['Strong', [5, 5, 5, 5], BLUE], ['Eventual', [3, 3, 5, 5], AMBER], ['Weak', [3, 5, 3, 5], RED]];
        plot.label(ctx, 'write x = 5 at t1 (old value 3)', 520, 30, { size: 13, weight: 800, align: 'center', color: th.text });
        rows.forEach(([t, vals, c], k) => { const y = 90 + k * 110; plot.label(ctx, t, 150, y + 5, { size: 14, weight: 800, align: 'right', color: c }); plot.line(ctx, [[170, y], [940, y]], th.axis, 1.5); plot.line(ctx, [[260, y - 30], [260, y + 30]], PURPLE, 2, [4, 4]); vals.forEach((v, j) => { const x = 360 + j * 160; plot.circle(ctx, x, y, 22, v === 5 ? GREEN : RED, { fill: VCS.rgba(v === 5 ? GREEN : RED, 0.2), lw: 2 }); plot.label(ctx, `read ${v}`, x, y + 5, { size: 11, weight: 800, align: 'center', color: th.text }); }); });
        plot.label(ctx, 't1', 260, 410, { size: 12, align: 'center', color: PURPLE });
        head.innerHTML = '<span class="ht-pill">CONSISTENCY</span><span class="ht-pill b">strong · eventual · weak</span><span class="ht-pill g">reads after a write</span>';
      } else if (fr.kind === 'pacelc') {
        const cell = (x, y, t, c) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.15); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.fillRect(x, y, 200, 60); ctx.strokeRect(x, y, 200, 60); ctx.restore(); plot.label(ctx, t, x + 100, y + 36, { size: 14, weight: 800, align: 'center', color: th.text }); };
        plot.label(ctx, 'Partition?', 500, 40, { size: 16, weight: 800, align: 'center', color: th.text });
        plot.arrow(ctx, 470, 52, 290, 100, RED, { w: 2, label: 'yes' }); plot.arrow(ctx, 530, 52, 710, 100, GREEN, { w: 2, label: 'no (Else)' });
        cell(90, 110, 'A or C', RED); cell(610, 110, 'L or C', GREEN);
        D.PACELC.forEach(([s, p, e], k) => { plot.label(ctx, s, 340, 230 + k * 36, { size: 13, align: 'right', color: th.text }); plot.label(ctx, `${p}/${e}`, 380, 230 + k * 36, { size: 13, weight: 800, color: p === 'PA' ? AMBER : BLUE }); });
        head.innerHTML = '<span class="ht-pill">PACELC</span><span class="ht-pill b">partition: A vs C</span><span class="ht-pill g">else: L vs C</span>';
      } else if (fr.kind === 'quorum') {
        const X = k => 500 + (k - (N - 1) / 2) * Math.min(110, 880 / N);
        for (let k = 0; k < N; k++) { const w = fr.ws.includes(k), r = fr.rs.includes(k), both = w && r; node(ctx, th, X(k), 210, both ? GREEN : w ? AMBER : r ? BLUE : SLATE, `R${k + 1}`, both ? 0.5 : 0.2); if (w) plot.label(ctx, 'v2', X(k), 175, { size: 12, weight: 800, align: 'center', color: AMBER }); else plot.label(ctx, 'v1', X(k), 175, { size: 12, align: 'center', color: th.muted }); }
        const span = (set, y, c, t) => { if (!set.length) return; const xs = set.map(X); plot.line(ctx, [[Math.min(...xs) - 30, y], [Math.max(...xs) + 30, y]], c, 6); plot.label(ctx, t, 60, y + 5, { size: 13, weight: 800, color: c }); set.forEach(k => plot.line(ctx, [[X(k), y], [X(k), y > 210 ? 236 : 184]], VCS.rgba(c, 0.6), 2)); };
        span(fr.ws, 120, AMBER, `write W = ${W}`); span(fr.rs, 300, BLUE, `read R = ${R}`);
        const ov = fr.ws.filter(k => fr.rs.includes(k)).length;
        plot.label(ctx, ov ? `overlap ${ov} → read returns v2 ✓` : 'no overlap → read returns stale v1 ✗', 500, 370, { size: 15, weight: 800, align: 'center', color: ov ? GREEN : RED });
        head.innerHTML = `<span class="ht-pill">QUORUM</span><span class="ht-pill b">N = ${N}, R = ${R}, W = ${W}</span><span class="ht-pill ${fr.q.ok ? 'g' : ''}">${fr.q.ok ? 'valid' : 'invalid'}</span>`;
      } else if (fr.kind === 'stale') {
        const Rs = Array.from({ length: N }, (_, k) => k + 1), bw = 760 / N;
        Rs.forEach((r, k) => { const s = D.stale(N, r, W), h = s * 280, x = 140 + k * bw; ctx.save(); ctx.fillStyle = VCS.rgba(r === R ? RED : SLATE, 0.7); ctx.fillRect(x + 6, 340 - h, bw - 12, Math.max(h, 1)); ctx.restore(); plot.label(ctx, `R = ${r}`, x + bw / 2, 362, { size: 12, align: 'center', color: th.muted }); plot.label(ctx, s.toFixed(3), x + bw / 2, 332 - h, { size: 12, weight: 700, align: 'center', color: th.text }); });
        plot.label(ctx, `P(stale read) with W = ${W} of N = ${N}`, 500, 30, { size: 14, weight: 800, align: 'center', color: th.text });
        head.innerHTML = `<span class="ht-pill">STALE READS</span><span class="ht-pill b">P = ${fr.st}</span><span class="ht-pill g">W = ${W}</span>`;
      }
      calc.textContent = fr.t;
    }
    const clamp = () => { R = Math.min(R, N); W = Math.min(W, N); };
    kit.slider(ctrl, 'replicas N', 3, 9, 1, N, v => { N = Math.round(v); clamp(); kit.setFrames(build(), true); }, v => `${Math.round(v)}`);
    kit.slider(ctrl, 'read quorum R', 1, 9, 1, R, v => { R = Math.round(v); clamp(); kit.setFrames(build(), true); }, v => `${Math.round(v)}`);
    kit.slider(ctrl, 'write quorum W', 1, 9, 1, W, v => { W = Math.round(v); clamp(); kit.setFrames(build(), true); }, v => `${Math.round(v)}`);
    return { frames: build(), render };
  });
})();
