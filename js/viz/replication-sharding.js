/* VisualCS simulation — replication and sharding: a write and three reads on a leader with two lagging followers (slider: follower F2 lag), read-routing fixes, commit latency for async / semi-sync / sync, range vs hash shard load with range-query fan-out, and resharding cost for mod N vs fixed partitions, from VCS.sdb */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('replication-sharding', function (kit) {
    const B = VCS.sdb, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = plot.canvas(kit.stage, 1000, 440, 'Replication lag, commit modes and shards');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', BLUE = '#2563eb', PURPLE = '#7c3aed';
    let LAG = 400;
    function build() {
      const f = [], any = B.readSeq('any', LAG), bad = any.ryw + any.mono;
      f.push({ s: 0, kind: 'lag', r: any, t: bad ? `the read at 200 ms goes to F2, which is ${LAG} ms behind → old profile (v1) after the user already saw v2` : `F2 is only ${LAG} ms behind, so every read here happens to be fresh — but a faster read would still be stale`, x: 'Asynchronous followers lag.' });
      f.push({ s: 1, kind: 'fix', rows: ['any', 'sticky', 'leader', 'lsn'].map(p => [p, B.readSeq(p, LAG)]), t: 'sticky replica, leader reads after a write, or a log-position check each remove both anomalies', x: 'Session guarantees by routing.' });
      f.push({ s: 2, kind: 'commit', lat: ['async', 'semi', 'sync'].map(m => B.commitLatency(m)), t: `async ${B.commitLatency('async')} ms (≈ ${B.atRisk(2000, LAG)} writes at risk at 2000 writes/s) · semi-sync ${B.commitLatency('semi')} ms · sync ${B.commitLatency('sync')} ms`, x: 'Latency vs durability.' });
      f.push({ s: 3, kind: 'shard', scheme: 'range', load: B.shardLoad('range'), rq: B.rangeQueryShards('range'), t: 'range shards by order id: every new order (990001–991000) lands on shard 4', x: 'Sequential keys → hotspot.' });
      f.push({ s: 4, kind: 'shard', scheme: 'hash', load: B.shardLoad('hash'), rq: B.rangeQueryShards('hash'), t: `hash(order id) mod 4 spreads them ${B.shardLoad('hash').join(' / ')}, but a 101-id range query must ask all 4 shards`, x: 'Even writes, scattered ranges.' });
      const pm = B.partitionMoves();
      f.push({ s: 5, kind: 'reshard', bars: [['hash mod 4 → mod 5', B.modMoves(4, 5), RED], ['hash mod 4 → mod 8', B.modMoves(4, 8), AMBER], ['16 partitions, 4 → 5 nodes', pm.keys, GREEN], ['fair share for the new node (1/5)', 200, BLUE]], pm, t: `adding a fifth server: mod N moves ${B.modMoves(4, 5)} of 1000 keys; moving partitions ${pm.moved.join(', ')} moves only ${pm.keys}`, x: 'Move whole partitions, not most keys.', end: true });
      return f;
    }
    function render(i, fr) {
      cv.clear(); const ctx = cv.ctx, th = plot.theme();
      if (fr.kind === 'lag') {
        const X = t => 130 + Math.min(t, 800) * 1.0, lanes = { L: 110, F1: 210, F2: 310 }, lag = { L: 0, F1: 50, F2: LAG };
        Object.entries(lanes).forEach(([n, y]) => { plot.label(ctx, n === 'L' ? 'leader' : `${n} (lag ${lag[n]} ms)`, 20, y + 5, { size: 13, weight: 800, color: th.text }); plot.line(ctx, [[X(0), y], [X(800), y]], th.muted, 1.5); });
        [0, 200, 400, 600, 800].forEach(t => { plot.line(ctx, [[X(t), 360], [X(t), 368]], th.muted, 1); plot.label(ctx, `${t} ms`, X(t), 386, { size: 12, align: 'center', color: th.muted }); });
        plot.circle(ctx, X(0), lanes.L, 9, BLUE, { fill: true }); plot.label(ctx, 'write v2', X(0) + 14, lanes.L - 14, { size: 13, weight: 700, color: BLUE });
        ['F1', 'F2'].forEach(n => { const t = lag[n]; plot.arrow(ctx, X(0), lanes.L + 6, X(t), lanes[n] - 8, PURPLE, { w: 1.5, dash: [5, 4] }); if (t <= 800) plot.label(ctx, `v2 arrives ${t} ms`, X(t) + 8, lanes[n] + 26, { size: 12, color: PURPLE }); else plot.label(ctx, 'v2 arrives after 800 ms', X(800) - 4, lanes[n] + 26, { size: 12, align: 'right', color: PURPLE }); });
        fr.r.reads.forEach(r => { const y = lanes[r.rep], c = r.v === 2 ? GREEN : RED; plot.circle(ctx, X(r.t), y, 11, c, { fill: true }); plot.label(ctx, `read → v${r.v}`, X(r.t), y - 18, { size: 13, weight: 800, align: 'center', color: c }); });
        head.innerHTML = `<span class="ht-pill">REPLICATION LAG</span><span class="ht-pill ${fr.r.ryw ? 'r' : 'g'}">read-your-writes ${fr.r.ryw ? 'broken' : 'ok'}</span><span class="ht-pill ${fr.r.mono ? 'r' : 'g'}">monotonic ${fr.r.mono ? 'broken' : 'ok'}</span>`;
      } else if (fr.kind === 'fix') {
        const name = { any: 'any replica', sticky: 'sticky (F1)', leader: 'leader after write', lsn: 'log-position check' };
        ['routing', 'read @100 ms', 'read @200 ms', 'read @600 ms', 'violations'].forEach((h, k) => plot.label(ctx, h, [30, 270, 450, 630, 830][k], 60, { size: 13, weight: 800, color: th.muted }));
        fr.rows.forEach(([p, r], k) => {
          const y = 110 + k * 70, v = r.ryw + r.mono;
          plot.label(ctx, name[p], 30, y, { size: 15, weight: 800, color: th.text });
          r.reads.forEach((x, q) => plot.label(ctx, `${x.rep} → v${x.v}`, [270, 450, 630][q], y, { size: 15, mono: true, weight: 700, color: x.v === 2 ? GREEN : RED }));
          plot.label(ctx, String(v), 860, y, { size: 18, weight: 800, align: 'center', color: v ? RED : GREEN });
        });
        head.innerHTML = '<span class="ht-pill">READ ROUTING</span>';
      } else if (fr.kind === 'commit') {
        const names = ['async (leader only)', 'semi-sync (1 follower)', 'sync (all followers)'], cols = [AMBER, GREEN, BLUE];
        plot.label(ctx, 'commit latency (follower RTTs 2 ms and 70 ms, local write 1 ms)', 30, 50, { size: 14, weight: 800, color: th.text });
        fr.lat.forEach((v, k) => { const y = 90 + k * 90; plot.label(ctx, names[k], 30, y + 26, { size: 14, weight: 700, color: th.text }); ctx.fillStyle = VCS.rgba(cols[k], 0.5); ctx.fillRect(260, y, Math.max(4, v * 9), 40); plot.label(ctx, `${v} ms`, 270 + Math.max(4, v * 9), y + 26, { size: 15, weight: 800, color: cols[k] }); });
        plot.label(ctx, `async risk on failover ≈ write rate × lag = 2000/s × ${LAG} ms ≈ ${B.atRisk(2000, LAG)} acknowledged writes`, 500, 400, { size: 14, weight: 700, align: 'center', color: RED });
        head.innerHTML = '<span class="ht-pill">COMMIT MODES</span>';
      } else if (fr.kind === 'shard') {
        const lbl = fr.scheme === 'range' ? ['1–250k', '250k–500k', '500k–750k', '750k–1M'] : ['h mod 4 = 0', '= 1', '= 2', '= 3'];
        plot.label(ctx, 'new orders landing on each shard (1000 in total)', 40, 40, { size: 14, weight: 800, color: th.text });
        fr.load.forEach((v, k) => { const x = 60 + k * 120, h = v * 0.3, y = 370 - h; ctx.fillStyle = VCS.rgba(v > 400 ? RED : GREEN, 0.5); ctx.fillRect(x, y, 80, h); plot.label(ctx, String(v), x + 40, y - 8, { size: 14, weight: 800, align: 'center', color: th.text }); plot.label(ctx, `shard ${k + 1}`, x + 40, 392, { size: 13, weight: 700, align: 'center', color: th.text }); plot.label(ctx, lbl[k], x + 40, 412, { size: 11, align: 'center', color: th.muted }); });
        plot.line(ctx, [[50, 370], [540, 370]], th.muted, 1.5);
        plot.label(ctx, 'range query ids 600000–600100', 780, 60, { size: 14, weight: 800, align: 'center', color: th.text });
        [0, 1, 2, 3].forEach(k => { const x = 620 + (k % 2) * 170, y = 100 + Math.floor(k / 2) * 110, hit = fr.rq.includes(k); ctx.fillStyle = VCS.rgba(hit ? PURPLE : th.muted, hit ? 0.25 : 0.08); ctx.fillRect(x, y, 150, 80); ctx.strokeStyle = hit ? PURPLE : th.muted; ctx.lineWidth = hit ? 2.5 : 1; ctx.strokeRect(x, y, 150, 80); plot.label(ctx, `shard ${k + 1}`, x + 75, y + 36, { size: 14, weight: 700, align: 'center', color: th.text }); plot.label(ctx, hit ? 'asked' : '—', x + 75, y + 58, { size: 12, align: 'center', color: hit ? PURPLE : th.muted }); });
        plot.label(ctx, `${fr.rq.length} shard${fr.rq.length > 1 ? 's' : ''} queried`, 780, 340, { size: 16, weight: 800, align: 'center', color: fr.rq.length > 1 ? AMBER : GREEN });
        head.innerHTML = `<span class="ht-pill">${fr.scheme.toUpperCase()} SHARDING</span><span class="ht-pill ${fr.scheme === 'range' ? 'r' : 'g'}">${fr.scheme === 'range' ? 'hotspot' : 'balanced'}</span>`;
      } else {
        plot.label(ctx, 'keys moved (of 1000) when a fifth server joins', 30, 46, { size: 14, weight: 800, color: th.text });
        fr.bars.forEach(([n, v, c], k) => { const y = 80 + k * 80; plot.label(ctx, n, 30, y + 26, { size: 14, weight: 700, color: th.text }); ctx.fillStyle = VCS.rgba(c, 0.5); ctx.fillRect(290, y, v * 0.7, 40); plot.label(ctx, String(v), 300 + v * 0.7, y + 26, { size: 15, weight: 800, color: c }); });
        plot.label(ctx, `partitions ${fr.pm.moved.join(', ')} move to the new node; per-node partition counts ${fr.pm.load.join(' / ')}`, 500, 415, { size: 13, align: 'center', color: th.muted });
        head.innerHTML = '<span class="ht-pill">RESHARDING</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'follower F2 replication lag (ms)', 0, 1000, 50, LAG, v => { LAG = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)} ms`);
    return { frames: build(), render };
  });
})();
