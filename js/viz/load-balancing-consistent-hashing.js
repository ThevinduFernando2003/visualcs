/* VisualCS simulation — load balancing and consistent hashing: active requests per server over time under round robin, least connections and power of two choices, then 1000 keys on a SHA-256 hash ring with 1 and V virtual nodes, and the keys moved when a fifth node joins vs modulo placement (slider: virtual nodes), from VCS.sd */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('load-balancing-consistent-hashing', function (kit) {
    const D = VCS.sd, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = plot.canvas(kit.stage, 1000, 440, 'Load balancing and consistent hashing');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const NC = { 'node-A': '#2563eb', 'node-B': '#16a34a', 'node-C': '#d97706', 'node-D': '#7c3aed', 'node-E': '#db2777' }, SC = ['#2563eb', '#16a34a', '#d97706', '#7c3aed'], RED = '#dc2626';
    const FOUR = ['node-A', 'node-B', 'node-C', 'node-D'];
    let V = 100;
    function build() {
      const f = [], names = { rr: 'round robin', lc: 'least connections', p2c: 'power of two choices' };
      ['rr', 'lc', 'p2c'].forEach((a, s) => { const b = D.balance(a); f.push({ s, kind: 'bal', a, b, t: `${names[a]}: requests per server ${b.assigned.join(' / ')}; busiest server peaked at ${b.peak} active`, x: { rr: 'Equal counts, unequal work: long requests stack up.', lc: 'Always pick the least busy server.', p2c: 'Two random samples are almost as good as checking all.' }[a] }); });
      const one = D.placement(FOUR, 1), s1 = D.spread(one.counts);
      f.push({ s: 3, kind: 'ring', nodes: FOUR, v: 1, pl: one, t: `1 position per node: ${Object.entries(one.counts).map(([n, c]) => n.slice(5) + ' ' + c).join(', ')} keys (min ${s1.min}, max ${s1.max})`, x: 'A few random points split the ring into very unequal arcs.' });
      const many = D.placement(FOUR, V), sv = D.spread(many.counts);
      f.push({ s: 4, kind: 'ring', nodes: FOUR, v: V, pl: many, t: `${V} virtual nodes each: ${Object.entries(many.counts).map(([n, c]) => n.slice(5) + ' ' + c).join(', ')} (min ${sv.min}, max ${sv.max})`, x: 'Many positions per node average out the arc lengths.' });
      const five = D.placement(FOUR.concat(['node-E']), V), moved = many.where.filter((n, k) => n !== five.where[k]).length, m4 = D.modPlace(FOUR), m5 = D.modPlace(FOUR.concat(['node-E'])), modMoved = m4.filter((n, k) => n !== m5[k]).length;
      f.push({ s: 5, kind: 'add', five, moved, modMoved, t: `add node-E (${V} vnodes): ${moved} keys move, all to node-E; hash mod N would move ${modMoved}`, x: 'Consistent hashing moves about K/N keys; modulo moves about N/(N+1).', end: true });
      return f;
    }
    function ringDraw(ctx, th, nodes, v, pl) {
      const cx = 250, cy = 225, R = 170, ang = p => p / 4294967296 * 2 * Math.PI - Math.PI / 2;
      ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 2 * Math.PI); ctx.stroke();
      D.KEYS.forEach((k, j) => { if (j % 4) return; const a = ang(D.h32(k)); ctx.fillStyle = VCS.rgba(NC[pl.where[j]], 0.75); ctx.fillRect(cx + Math.cos(a) * (R - 14) - 2, cy + Math.sin(a) * (R - 14) - 2, 4, 4); });
      D.ring(nodes, Math.min(v, 200)).forEach(p => { const a = ang(p.pos); plot.line(ctx, [[cx + Math.cos(a) * (R - 6), cy + Math.sin(a) * (R - 6)], [cx + Math.cos(a) * (R + 10), cy + Math.sin(a) * (R + 10)]], NC[p.node], v > 20 ? 1.5 : 4); });
      plot.label(ctx, v + ' vnode' + (v > 1 ? 's' : '') + ' per node', cx, cy + 5, { size: 14, weight: 800, align: 'center', color: th.text });
      const ks = Object.keys(pl.counts), max = 500; ks.forEach((n, q) => { const y = 60 + q * 64, w = pl.counts[n] / max * 360; ctx.fillStyle = VCS.rgba(NC[n], 0.5); ctx.fillRect(560, y, w, 36); plot.label(ctx, `${n} ${pl.counts[n]}`, 570 + w, y + 24, { size: 14, weight: 800, color: th.text }); });
      plot.line(ctx, [[560 + 1000 / ks.length / max * 360, 50], [560 + 1000 / ks.length / max * 360, 60 + ks.length * 64]], RED, 1.5, [5, 4]); plot.label(ctx, 'fair share', 560 + 1000 / ks.length / max * 360, 44, { size: 11, align: 'center', color: RED });
    }
    function render(i, fr) {
      cv.clear(); const ctx = cv.ctx, th = plot.theme();
      if (fr.kind === 'bal') {
        const X = k => 80 + k * 21.5, Y = n => 380 - n * 40;
        plot.line(ctx, [[80, 380], [940, 380]], '#94a3b8', 1); [0, 2, 4, 6, 8].forEach(n => plot.label(ctx, String(n), 70, Y(n) + 4, { size: 12, align: 'right', color: th.muted }));
        for (let s = 0; s < 4; s++) plot.line(ctx, fr.b.series.map((r, k) => [X(k), Y(r[s])]), SC[s], 2.5);
        plot.line(ctx, [[80, Y(fr.b.peak)], [940, Y(fr.b.peak)]], RED, 1.5, [6, 4]); plot.label(ctx, 'peak ' + fr.b.peak, 940, Y(fr.b.peak) - 8, { size: 13, weight: 800, align: 'right', color: RED });
        plot.label(ctx, 'active requests per server (sampled every 10 ticks)', 80, 40, { size: 14, weight: 800, color: th.text }); plot.label(ctx, 'time →', 940, 405, { size: 12, align: 'right', color: th.muted });
        head.innerHTML = `<span class="ht-pill">BALANCER</span><span class="ht-pill ${fr.a === 'rr' ? 'r' : 'g'}">${fr.a.toUpperCase()}</span>`;
      } else if (fr.kind === 'ring') { ringDraw(ctx, th, fr.nodes, fr.v, fr.pl); head.innerHTML = `<span class="ht-pill">RING</span><span class="ht-pill ${fr.v > 1 ? 'g' : 'r'}">${fr.v} vnode${fr.v > 1 ? 's' : ''}</span>`; }
      else {
        ringDraw(ctx, th, FOUR.concat(['node-E']), V, fr.five);
        plot.label(ctx, `keys moved: ring ${fr.moved} · mod N ${fr.modMoved}`, 740, 400, { size: 16, weight: 800, align: 'center', color: RED });
        head.innerHTML = '<span class="ht-pill">SCALE OUT</span><span class="ht-pill g">+ node-E</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'virtual nodes per server', 1, 200, 1, V, v => { V = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
