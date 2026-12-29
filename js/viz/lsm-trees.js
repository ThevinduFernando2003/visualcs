/* VisualCS simulation — LSM trees: a seeded put/delete workload (slider: seed) fills the memtable and flushes sorted runs; leveled and size-tiered compaction states over time; point lookups walking memtable and runs newest first with tombstones; Bloom-filter savings; and write amplification vs runs searched, all checked against a plain map, from VCS.db */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('lsm-trees', function (kit) {
    const B = VCS.db, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = plot.canvas(kit.stage, 1000, 440, 'Memtable, sorted runs and compaction');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', BLUE = '#2563eb', PURPLE = '#7c3aed';
    let SEED = 21;
    const KEYS = Array.from({ length: 30 }, (_, i) => 'k' + String(i).padStart(2, '0'));
    function runsOf(t) { return t.tiers.length ? t.tiers.map((r, i) => [`tier run ${i + 1}`, r]) : t.L0.map((r, i) => [`L0 run ${i + 1}`, r]).concat(t.levels.map((l, i) => l[0] ? [`L${i + 1}`, l[0]] : null).filter(Boolean)); }
    function build() {
      const ops = B.lsmWorkload(96, SEED), m = new Map(); ops.forEach(([o, k, v]) => m.set(k, o === 'del' ? null : v));
      const lv = B.lsm(ops, { strategy: 'leveled' }), ti = B.lsm(ops, { strategy: 'tiered' }), early = B.lsm(ops.slice(0, 10), { strategy: 'leveled' });
      const tally = t => KEYS.reduce((a, k) => { const g = t.get(k), n = t.get(k, false), want = m.has(k) ? m.get(k) : undefined; a.ok += ((want == null) ? g.v == null : g.v === want) ? 1 : 0; a.p += g.probes; a.n += n.probes; return a; }, { ok: 0, p: 0, n: 0 });
      const a = tally(lv), b = tally(ti), del = [...m.entries()].find(([k, v]) => v === null && lv.get(k).v === null) || [...m.entries()].find(([, v]) => v === null), live = [...m.entries()].find(([, v]) => v !== null);
      const look = [live && live[0], del && del[0], 'k27'].filter(Boolean).map(k => [k, lv.get(k), lv.get(k, false), m.has(k) ? m.get(k) : undefined]);
      const f = [];
      f.push({ s: 0, kind: 'write', t: early, ops: ops.slice(0, 10), t2: `first 10 ops: ${early.events.filter(e => e[0] === 'flush').length} flushes of 4 sorted entries; memtable now holds ${early.mem.size}`, x: 'Writes hit the log and memtable only.' });
      f.push({ s: 1, kind: 'state', t: lv, name: 'leveled', t2: `leveled: ${lv.events.filter(e => e[0] !== 'flush').length} compactions · wrote ${lv.written} entries for ${lv.userBytes} user writes → WA ${lv.wa.toFixed(2)} · ${runsOf(lv).length} runs`, x: 'Each level is one sorted run.' });
      f.push({ s: 2, kind: 'state', t: ti, name: 'size-tiered', t2: `size-tiered: ${ti.events.filter(e => e[0] !== 'flush').length} merges · wrote ${ti.written} → WA ${ti.wa.toFixed(2)} · ${runsOf(ti).length} runs`, x: 'Similar-sized runs merge together.' });
      f.push({ s: 3, kind: 'look', t: lv, look, t2: `lookups (leveled): ${look.map(([k, g]) => `${k} → ${g.v === null ? 'deleted' : g.v === undefined ? 'absent' : g.v} via ${g.where}`).join(' · ')} · ${a.ok}/30 and ${b.ok}/30 match a map`, x: 'Newest data first; tombstones hide older values.' });
      f.push({ s: 4, kind: 'bloom', a, b, t2: `runs searched over 30 lookups: leveled ${a.n} → ${a.p}, tiered ${b.n} → ${b.p} with Bloom filters`, x: 'Filters skip runs that cannot hold the key.' });
      f.push({ s: 5, kind: 'trade', lv, ti, a, b, t2: `leveled WA ${lv.wa.toFixed(2)}, ${a.n} runs searched · tiered WA ${ti.wa.toFixed(2)}, ${b.n} runs searched (no filters)`, x: 'Write cost vs read cost.', end: true });
      return f.map(x => Object.assign(x, { lsm: x.t, t: x.t2 }));
    }
    function runBox(ctx, th, x, y, w, run, label, c) {
      ctx.fillStyle = VCS.rgba(c, 0.16); ctx.fillRect(x, y, w, 46); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, 46);
      plot.label(ctx, `${label} · ${run.entries.length} keys`, x + 8, y + 18, { size: 13, weight: 800, color: th.text });
      const shown = run.entries.slice(0, Math.max(1, Math.floor((w - 16) / 44)));
      plot.label(ctx, shown.map(([k, v]) => v === null ? `${k}✗` : k).join(' ') + (shown.length < run.entries.length ? ' …' : ''), x + 8, y + 38, { size: 11, mono: true, color: th.text });
    }
    function render(i, fr) {
      cv.clear(); const ctx = cv.ctx, th = plot.theme(), t = fr.lsm;
      if (fr.kind === 'write') {
        plot.label(ctx, 'operations', 40, 40, { size: 13, weight: 800, color: th.muted });
        fr.ops.forEach(([o, k, v], j) => plot.label(ctx, o === 'del' ? `del ${k}` : `put ${k}=${v}`, 40, 70 + j * 32, { size: 14, mono: true, color: o === 'del' ? RED : th.text }));
        plot.label(ctx, 'memtable (sorted, in RAM)', 330, 40, { size: 13, weight: 800, color: GREEN });
        [...t.mem.entries()].sort().forEach(([k, v], j) => plot.label(ctx, `${k} = ${v === null ? 'tombstone' : v}`, 330, 70 + j * 30, { size: 14, mono: true, color: v === null ? RED : th.text }));
        plot.label(ctx, 'flushed sorted runs (immutable)', 600, 40, { size: 13, weight: 800, color: AMBER });
        runsOf(t).forEach(([n, r], j) => runBox(ctx, th, 600, 60 + j * 60, 360, r, n, AMBER));
        plot.label(ctx, '✗ = tombstone (delete marker)', 600, 400, { size: 12, color: th.muted });
        head.innerHTML = '<span class="ht-pill">WRITE PATH</span><span class="ht-pill g">WAL + memtable</span>';
      } else if (fr.kind === 'state') {
        const rs = runsOf(t), mx = Math.max(...rs.map(([, r]) => r.entries.length), 1);
        plot.label(ctx, `${fr.name} after all 96 operations (memtable ${t.mem.size} entries)`, 40, 36, { size: 15, weight: 800, color: th.text });
        rs.forEach(([n, r], j) => runBox(ctx, th, 40, 60 + j * 62, Math.max(200, r.entries.length / mx * 900), r, n, fr.name === 'leveled' ? AMBER : PURPLE));
        plot.label(ctx, `compaction log: ${t.events.filter(e => e[0] !== 'flush').map(e => `${e[0]} (${e[1]})`).slice(-5).join(', ')}`, 40, 400, { size: 12, color: th.muted });
        head.innerHTML = `<span class="ht-pill">${fr.name.toUpperCase()}</span><span class="ht-pill b">WA ${t.wa.toFixed(2)}</span><span class="ht-pill">${rs.length} runs</span>`;
      } else if (fr.kind === 'look') {
        const rs = [['memtable']].concat(runsOf(t).map(([n]) => [n]));
        rs.forEach(([n], j) => plot.label(ctx, n, 220 + j * 150, 50, { size: 13, weight: 800, align: 'center', color: th.muted }));
        fr.look.forEach(([k, g, gNo, want], q) => { const y = 110 + q * 100; plot.label(ctx, `get ${k}`, 40, y + 5, { size: 16, mono: true, weight: 800, color: th.text });
          const stop = g.where === 'memtable' ? 0 : g.where === 'not found' ? rs.length : rs.findIndex(r => r[0] === g.where);
          rs.forEach((r, j) => { const x = 220 + j * 150; if (j > stop) return; const hit = j === stop; ctx.beginPath(); ctx.arc(x, y, 13, 0, Math.PI * 2); ctx.fillStyle = hit ? (g.v === null ? RED : GREEN) : VCS.rgba(th.muted, 0.5); ctx.fill(); if (j < stop) plot.arrow(ctx, x + 14, y, x + 136, y, th.muted, { w: 1.5 }); });
          plot.label(ctx, `→ ${g.v === null ? 'deleted (tombstone found)' : g.v === undefined ? (want === null ? 'absent (tombstone and old value already compacted away)' : 'absent') : g.v} · map says ${want === null ? 'deleted' : want === undefined ? 'absent' : want}`, 220, y + 38, { size: 13, weight: 700, color: (want == null ? g.v == null : g.v === want) ? GREEN : RED }); });
        head.innerHTML = '<span class="ht-pill">READ PATH</span><span class="ht-pill g">newest first</span>';
      } else if (fr.kind === 'bloom') {
        const rows = [['leveled', fr.a], ['size-tiered', fr.b]], mx = Math.max(fr.a.n, fr.b.n);
        rows.forEach(([n, a], k) => { const y = 90 + k * 140; plot.label(ctx, n, 40, y + 20, { size: 16, weight: 800, color: th.text }); [['no filters', a.n, th.muted], ['Bloom filters', a.p, GREEN]].forEach(([l, v, c], q) => { const w = v / mx * 600; ctx.fillStyle = c; ctx.fillRect(220, y + q * 46, Math.max(3, w), 34); plot.label(ctx, `${l}: ${v} runs searched`, 230 + w, y + q * 46 + 23, { size: 14, weight: 700, color: th.text }); }); });
        plot.label(ctx, '10 bits per key, 7 hash functions → ≈ 0.82% false positives per run checked', 500, 400, { size: 13, align: 'center', color: th.muted });
        head.innerHTML = '<span class="ht-pill">BLOOM FILTERS</span><span class="ht-pill g">30 lookups</span>';
      } else {
        const x0 = 120, y0 = 370, W = 760, H = 290, mxW = Math.max(3, Math.ceil(Math.max(fr.lv.wa, fr.ti.wa))), mxR = Math.max(fr.a.n, fr.b.n) * 1.2, X = v => x0 + v / mxW * W, Y = v => y0 - v / mxR * H;
        plot.line(ctx, [[x0, y0], [x0 + W, y0]], th.muted, 1); plot.line(ctx, [[x0, y0], [x0, y0 - H]], th.muted, 1);
        [[fr.lv, fr.a, 'leveled', AMBER], [fr.ti, fr.b, 'size-tiered', PURPLE]].forEach(([t, a, n, c]) => { ctx.beginPath(); ctx.arc(X(t.wa), Y(a.n), 14, 0, Math.PI * 2); ctx.fillStyle = c; ctx.fill(); plot.label(ctx, `${n} (WA ${t.wa.toFixed(2)}, ${a.n} runs)`, X(t.wa), Y(a.n) - 22, { size: 14, weight: 800, align: 'center', color: c }); });
        Array.from({ length: mxW + 1 }, (_, v) => v).forEach(v => plot.label(ctx, String(v), X(v), y0 + 22, { size: 12, align: 'center', color: th.muted }));
        plot.label(ctx, 'write amplification →', x0 + W / 2, y0 + 48, { size: 12, align: 'center', color: th.muted }); plot.label(ctx, 'runs searched (30 lookups, no filters) ↑', x0, y0 - H - 12, { size: 12, color: th.muted });
        head.innerHTML = '<span class="ht-pill">TRADE-OFF</span><span class="ht-pill b">write vs read</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'workload seed', 1, 40, 1, SEED, v => { SEED = Math.round(v); kit.setFrames(build(), true); }, v => `seed ${Math.round(v)}`);
    return { frames: build(), render };
  });
})();
