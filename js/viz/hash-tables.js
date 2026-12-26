/* VisualCS simulation — hash tables: nine keys hashed to home slots, separate chaining growing lists, linear probing with every probe drawn and the cluster forming, quadratic and double-hashing tables compared, measured probe counts against the expected-probe formulas as the load factor rises, and a doubling table with its amortised cost (sliders: table size m, load factor α), from VCS.sh */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('hash-tables', function (kit) {
    const S = VCS.sh, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 440, 'Hash tables');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', TEAL = '#0d9488';
    const PRIMES = [11, 13, 17, 19, 23];
    let m = 11, alpha = 0.75;
    function build() {
      const f = [], K = S.HKEYS, home = K.map(k => S.hDiv(k, m));
      f.push({ s: 0, kind: 'home', t: `h(k) = k mod ${m}: ` + K.map((k, j) => `${k}→${home[j]}`).join(' · ') + `; load factor α = ${K.length}/${m} = ${(K.length / m).toFixed(2)}`, x: 'Keys sharing a home slot collide; something must give.' });
      const ch = S.chainInsert(K, m);
      ch.log.forEach((l, j) => f.push({ s: 1, kind: 'chain', l, t: `chaining: insert ${l.k} at slot ${l.h}` + (l.T[l.h].length > 1 ? ` (collision: chain length ${l.T[l.h].length})` : ''), x: 'Each slot holds a list; a search walks only its own slot’s list.' }));
      f[f.length - 1].t += ` · longest chain ${ch.maxLen}, average successful search ${ch.avgSucc.toFixed(2)} probes`;
      const lin = S.openInsert(K, m, 'linear');
      lin.log.forEach((l, j) => f.push({ s: 2, kind: 'probe', meth: 'linear', l, prev: j ? lin.log[j - 1].T : Array(m).fill(null), t: `linear probing: ${l.k} probes ${l.seq.join(' → ')} (${l.seq.length} probe${l.seq.length > 1 ? 's' : ''})`, x: 'Every key landing anywhere in a run extends that run: primary clustering.' }));
      f[f.length - 1].t += ` · total ${lin.total} probes, occupied runs ${S.clusters(lin.T).join(', ')}`;
      const all = ['linear', 'quadratic', 'double'].map(meth => [meth, S.openInsert(K, m, meth)]);
      f.push({ s: 3, kind: 'compare', all, t: all.map(([meth, o]) => `${meth}: ${o.total} probes, runs ${S.clusters(o.T).join('/')}`).join(' · '), x: 'Quadratic jumps and per-key step sizes break up the clusters.' });
      const ms = ['chain', 'linear', 'double'].map(k => [k, S.measure(k, 1009, alpha)]), T = S.theory;
      f.push({ s: 4, kind: 'load', ms, t: `α = ${alpha}: unsuccessful search measured / formula — chaining ${ms[0][1].uns.toFixed(2)} / ${T.chainU(alpha).toFixed(2)}, linear ${ms[1][1].uns.toFixed(2)} / ${T.linU(alpha).toFixed(2)}, double ${ms[2][1].uns.toFixed(2)} / ${T.uniU(alpha).toFixed(2)}`, x: 'Open addressing blows up as α → 1; linear probing first.' });
      const rs = S.resize(100);
      f.push({ s: 5, kind: 'resize', rs, t: `100 inserts, start capacity 4, double when α > 0.75: ${rs.ev.map(e => `${e.from}→${e.to}`).join(', ')}; ${rs.copies} copies → ${rs.amort.toFixed(2)} operations per insert`, x: 'Copies form a geometric series below 2n: amortised O(1).', end: true });
      return f;
    }
    function slots(ctx, th, T, y, opts = {}) {
      const w = Math.min(80, 900 / m), x0 = 500 - w * m / 2;
      for (let i = 0; i < m; i++) {
        const c = opts.hl && opts.hl(i);
        ctx.fillStyle = c ? VCS.rgba(c, 0.18) : T[i] !== null && T[i] !== undefined ? VCS.rgba(BLUE, 0.08) : th.surface; ctx.fillRect(x0 + i * w, y, w - 4, 44);
        ctx.strokeStyle = c || th.grid; ctx.lineWidth = c ? 2.5 : 1; ctx.strokeRect(x0 + i * w, y, w - 4, 44);
        if (T[i] !== null && T[i] !== undefined) plot.label(ctx, String(T[i]), x0 + i * w + (w - 4) / 2, y + 28, { size: 16, weight: 800, align: 'center', mono: true, color: c || th.text });
        plot.label(ctx, String(i), x0 + i * w + (w - 4) / 2, y + 60, { size: 11, align: 'center', color: th.muted });
      }
      return i => x0 + i * w + (w - 4) / 2;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), K = S.HKEYS;
      if (fr.kind === 'home') {
        const X = slots(ctx, th, Array(m).fill(null), 300), kw = 900 / K.length;
        K.forEach((k, j) => { const x = 50 + j * kw + kw / 2, h = S.hDiv(k, m), clash = K.filter(q => S.hDiv(q, m) === h).length > 1; plot.circle(ctx, x, 70, 26, clash ? RED : BLUE, { fill: VCS.rgba(clash ? RED : BLUE, 0.12), lw: 2 }); plot.label(ctx, String(k), x, 76, { size: 16, weight: 800, align: 'center', color: clash ? RED : BLUE }); plot.arrow(ctx, x, 98, X(h), 294, VCS.rgba(clash ? RED : BLUE, 0.6), { w: 1.5 }); });
        plot.label(ctx, 'red = shares its home slot with another key', 30, 400, { size: 13, weight: 700, color: RED });
        head.innerHTML = `<span class="ht-pill">HASH</span><span class="ht-pill b">m = ${m}</span><span class="ht-pill">α = ${(K.length / m).toFixed(2)}</span>`;
      } else if (fr.kind === 'chain') {
        const T = fr.l.T, X = slots(ctx, th, Array(m).fill(null), 40, { hl: j => j === fr.l.h ? AMBER : null });
        T.forEach((c, j) => c.forEach((v, q) => { const y = 120 + q * 60; plot.arrow(ctx, X(j), y - (q ? 24 : 34), X(j), y - 20, th.muted, { w: 1.5 }); plot.circle(ctx, X(j), y, 20, v === fr.l.k ? AMBER : BLUE, { fill: VCS.rgba(v === fr.l.k ? AMBER : BLUE, 0.15), lw: 2 }); plot.label(ctx, String(v), X(j), y + 5, { size: 14, weight: 800, align: 'center', color: v === fr.l.k ? AMBER : BLUE }); }));
        head.innerHTML = `<span class="ht-pill">CHAINING</span><span class="ht-pill b">insert ${fr.l.k}</span><span class="ht-pill">longest ${Math.max(...T.map(c => c.length))}</span>`;
      } else if (fr.kind === 'probe') {
        const seq = fr.l.seq, X = slots(ctx, th, fr.l.T, 200, { hl: j => j === seq[seq.length - 1] ? GREEN : seq.includes(j) ? RED : null });
        seq.forEach((p, q) => { if (q) plot.arrow(ctx, X(seq[q - 1]), 190, X(p), 190, RED, { w: 2, bend: Math.abs(p - seq[q - 1]) > 1 ? 0.5 : 0.35 }); });
        plot.label(ctx, `key ${fr.l.k}: home ${seq[0]}, probes ${seq.join(' → ')}`, 40, 60, { size: 18, weight: 800, color: AMBER });
        const runs = S.clusters(fr.l.T); plot.label(ctx, `occupied runs: ${runs.join(', ')}`, 40, 330, { size: 15, weight: 700, color: PURPLE });
        head.innerHTML = `<span class="ht-pill">LINEAR PROBING</span><span class="ht-pill r">${seq.length} probe${seq.length > 1 ? 's' : ''}</span>`;
      } else if (fr.kind === 'compare') {
        fr.all.forEach(([meth, o], j) => { const y = 30 + j * 130; slots(ctx, th, o.T, y, {}); plot.label(ctx, `${meth}: ${o.total} probes · runs ${S.clusters(o.T).join(', ')}`, 500 - Math.min(80, 900 / m) * m / 2, y + 88, { size: 14, weight: 800, color: [RED, AMBER, PURPLE][j] }); });
        head.innerHTML = '<span class="ht-pill">COMPARE</span><span class="ht-pill">h + i · h + i + 3i² · h + i·(1 + k mod ${m - 2})</span>';
      } else if (fr.kind === 'load') {
        const bx = { x: 80, y: 30, w: 520, h: 340 }, X = a => bx.x + a / 0.95 * bx.w, Y = v => bx.y + bx.h - Math.log10(v) / Math.log10(60) * bx.h, T = S.theory;
        [1, 2, 5, 10, 20, 50].forEach(v => { plot.line(ctx, [[bx.x, Y(v)], [bx.x + bx.w, Y(v)]], th.grid, 1); plot.label(ctx, String(v), bx.x - 8, Y(v) + 4, { size: 11, align: 'right', color: th.muted }); });
        [0, 0.25, 0.5, 0.75, 0.95].forEach(a => plot.label(ctx, String(a), X(a), bx.y + bx.h + 18, { size: 11, align: 'center', color: th.muted }));
        const curves = [['chaining 1 + α', TEAL, T.chainU], ['linear ½(1 + 1/(1−α)²)', RED, T.linU], ['double ≈ 1/(1−α)', PURPLE, T.uniU]];
        curves.forEach(([lab, c, fn], j) => { const pts = []; for (let a = 0.01; a <= 0.95; a += 0.01) pts.push([X(a), Y(Math.min(60, fn(a)))]); plot.line(ctx, pts, c, 2.5); const mv = fr.ms[j][1].uns; plot.circle(ctx, X(alpha), Y(Math.min(60, mv)), 7, c, { fill: c }); plot.label(ctx, `${lab}: measured ${mv.toFixed(2)}`, 630, 80 + j * 34, { size: 13, weight: 800, color: c }); });
        plot.line(ctx, [[X(alpha), bx.y], [X(alpha), bx.y + bx.h]], AMBER, 1.5, [5, 4]);
        plot.label(ctx, 'unsuccessful-search probes vs α (log); dots measured, m = 1009', 630, 200, { size: 12, color: th.muted });
        plot.label(ctx, 'load factor α', bx.x + bx.w / 2, bx.y + bx.h + 38, { size: 12, align: 'center', color: th.muted });
        head.innerHTML = `<span class="ht-pill">LOAD FACTOR</span><span class="ht-pill b">α = ${alpha}</span>`;
      } else {
        const rs = fr.rs, bx = { x: 80, y: 30, w: 520, h: 340 }, X = i => bx.x + i / 100 * bx.w, Y = v => bx.y + bx.h - v / 300 * bx.h;
        [0, 100, 200, 300].forEach(v => { plot.line(ctx, [[bx.x, Y(v)], [bx.x + bx.w, Y(v)]], th.grid, 1); plot.label(ctx, String(v), bx.x - 8, Y(v) + 4, { size: 11, align: 'right', color: th.muted }); });
        let cap = 4, cost = 0, size = 0; const capPts = [], costPts = [];
        for (let i = 1; i <= 100; i++) { if ((size + 1) / cap > 0.75) { cost += size; cap *= 2; } size++; cost++; capPts.push([X(i), Y(cap)]); costPts.push([X(i), Y(cost)]); }
        plot.line(ctx, capPts, BLUE, 2.5); plot.line(ctx, costPts, AMBER, 3); plot.line(ctx, [[X(0), Y(0)], [X(100), Y(300)]], RED, 1.5, [6, 4]);
        [['capacity', BLUE], ['total work (inserts + copies)', AMBER], ['3n bound', RED]].forEach(([s, c], j) => plot.label(ctx, s, 640, 80 + j * 32, { size: 14, weight: 800, color: c }));
        plot.label(ctx, `${rs.copies} copies over 100 inserts`, 640, 200, { size: 14, weight: 700, color: th.text });
        plot.label(ctx, 'inserts', bx.x + bx.w / 2, bx.y + bx.h + 24, { size: 12, align: 'center', color: th.muted });
        head.innerHTML = `<span class="ht-pill">RESIZE</span><span class="ht-pill g">${rs.amort.toFixed(2)} per insert</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'table size m', 0, 4, 1, 0, v => { m = PRIMES[Math.round(v)]; kit.setFrames(build(), true); }, v => String(PRIMES[Math.round(v)]));
    kit.slider(ctrl, 'load factor α', 0.3, 0.95, 0.05, alpha, v => { alpha = Math.round(v * 20) / 20; kit.setFrames(build(), true); }, v => (Math.round(v * 20) / 20).toFixed(2));
    return { frames: build(), render };
  });
})();
