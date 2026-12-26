/* VisualCS simulation — P vs NP: growth curves of n … n! on a log scale with times at 10⁹ steps/s (slider: n), the largest n solvable in an hour, a subset-sum include/exclude search tree explored leaf by leaf (slider: target), a certificate checked in a few additions, a Hamiltonian-path verifier, and the class diagram, from VCS.cx */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('p-np-classes', function (kit) {
    const X = VCS.cx, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 440, 'P vs NP');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', TEAL = '#0891b2', PINK = '#db2777';
    const COLS = [BLUE, TEAL, GREEN, AMBER, RED, PURPLE];
    let N = 30, T = X.SS_T;
    function build() {
      const f = [];
      f.push({ s: 0, kind: 'growth', t: `n = ${N}: ${X.FUN.map(([nm, g]) => `${nm} → ${X.fmtTime(g(N))}`).join(' · ')}`, x: 'Polynomials bend gently on a log scale; 2ⁿ is a straight line up; n! curves even faster.' });
      f.push({ s: 1, kind: 'budget', t: `one hour at 10⁹ steps/s: ${X.FUN.map(([nm, g]) => `${nm} ≤ ${X.maxNfast(g, 3600).toLocaleString('en')}`).join(' · ')}`, x: 'A 1000× faster machine multiplies n by 10 for n³ but adds only about 10 to n for 2ⁿ.' });
      const se = X.subsetSearch(X.SS, T), stops = se.found ? se.found.order + 1 : se.total;
      [4, 8, 12, 16, 24, 32].filter(k => k < stops).concat([stops]).forEach((k, j, arr) => {
        const done = j === arr.length - 1;
        f.push({ s: 2, kind: 'search', se, upto: k, t: done ? (se.found ? `leaf ${k} of ${se.total}: {${se.found.path.map(i => X.SS[i]).join(', ')}} sums to ${T} → YES` : `all ${se.total} leaves checked, none sums to ${T} → NO (and no short certificate proves it)`) : `searching… ${k} of ${se.total} subsets checked, none sums to ${T} yet`, x: 'Each level decides one item: include (left) or exclude (right). n items → 2ⁿ leaves.' });
      });
      if (se.found) f.push({ s: 3, kind: 'verify', se, t: `verify the certificate: ${se.found.path.map(i => X.SS[i]).join(' + ')} = ${T} ✓ in ${se.found.path.length + 1} operations`, x: 'Checking takes O(n) — this is what puts subset sum in NP.' });
      else f.push({ s: 3, kind: 'verify', se, t: `no certificate exists for target ${T}; a “no” has no obvious short proof (that would be co-NP)`, x: 'NP only promises short proofs for yes-instances.' });
      f.push({ s: 3, kind: 'ham', t: `Hamiltonian path certificates: ${X.HAM.good.join('–')} passes all ${X.HAM.n - 1} edge checks; ${X.HAM.bad.join('–')} fails at ${X.verifyHamPath(X.HAM.n, X.HAM.E, X.HAM.bad).bad.map(i => X.HAM.bad[i] + '–' + X.HAM.bad[i + 1]).join(' and ')}`, x: 'A verifier checks: a permutation, and every consecutive pair is an edge.' });
      f.push({ s: 4, kind: 'classes', t: 'Class map (assuming P ≠ NP): P inside NP ∩ co-NP; NP-complete at the top of NP; NP-hard reaches beyond NP', x: 'NP-hard problems need not be in NP; NP-complete = NP ∩ NP-hard.' });
      f.push({ s: 5, kind: 'worlds', t: 'If P = NP, the NP-complete problems collapse into P; if P ≠ NP, they stay out of P and NP-intermediate problems exist (Ladner)', x: 'Most researchers expect P ≠ NP, but it is unproved.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'growth') {
        const box = { x: 80, y: 30, w: 600, h: 360 }, X0 = n => box.x + (n - 1) / 59 * box.w, Y0 = v => box.y + box.h - Math.min(Math.log10(Math.max(v, 1)), 30) / 30 * box.h;
        for (let e = 0; e <= 30; e += 5) { plot.line(ctx, [[box.x, Y0(10 ** e)], [box.x + box.w, Y0(10 ** e)]], th.grid, 1); plot.label(ctx, `10^${e}`, box.x - 8, Y0(10 ** e) + 4, { size: 11, align: 'right', color: th.muted }); }
        for (let n = 10; n <= 60; n += 10) plot.label(ctx, String(n), X0(n), box.y + box.h + 18, { size: 11, align: 'center', color: th.muted });
        plot.label(ctx, 'n', box.x + box.w / 2, box.y + box.h + 38, { size: 12, align: 'center', color: th.muted });
        X.FUN.forEach(([nm, g], k) => { const pts = []; for (let n = 1; n <= 60; n++) { const v = g(n); if (Math.log10(Math.max(v, 1)) <= 30) pts.push([X0(n), Y0(v)]); } plot.line(ctx, pts, COLS[k], 2.5); });
        plot.line(ctx, [[X0(N), box.y], [X0(N), box.y + box.h]], th.text, 1.2, [5, 4]);
        plot.label(ctx, '1 hour', box.x + box.w - 4, Y0(3.6e12) - 4, { size: 11, align: 'right', color: RED });
        plot.line(ctx, [[box.x, Y0(3.6e12)], [box.x + box.w, Y0(3.6e12)]], RED, 1, [3, 3]);
        plot.table(ctx, 720, 60, [['f(n)', `time n=${N}`]].concat(X.FUN.map(([nm, g]) => [nm, X.fmtTime(g(N))])), { colW: [90, 160], rowH: 34, head: true, color: (r, c) => r > 0 && c === 0 ? COLS[r - 1] : null, size: 13 });
        head.innerHTML = `<span class="ht-pill">GROWTH</span><span class="ht-pill b">n = ${N}</span><span class="ht-pill r">2ⁿ: ${X.fmtTime(2 ** N)}</span>`;
      } else if (fr.kind === 'budget') {
        const rows = X.FUN.map(([nm, g]) => [nm, X.maxNfast(g, 3600), X.maxNfast(g, 3600, 1e12)]), L = v => Math.log10(v);
        rows.forEach(([nm, a, b], k) => { const y = 50 + k * 60; plot.label(ctx, nm, 120, y + 22, { size: 14, weight: 800, align: 'right', color: COLS[k] }); const w1 = L(a) / 13 * 560, w2 = L(b) / 13 * 560; ctx.fillStyle = VCS.rgba(COLS[k], 0.18); ctx.fillRect(140, y, w2, 32); ctx.fillStyle = VCS.rgba(COLS[k], 0.6); ctx.fillRect(140, y, w1, 32); plot.label(ctx, `${a.toLocaleString('en')}  →  ${b.toLocaleString('en')}`, 150 + w2, y + 22, { size: 13, weight: 700, color: th.text }); });
        plot.label(ctx, 'largest n in one hour (log scale): dark = 10⁹ steps/s, light = 1000× faster', 140, 420, { size: 13, color: th.muted });
        head.innerHTML = '<span class="ht-pill">BUDGET</span><span class="ht-pill g">n³: ×10</span><span class="ht-pill r">2ⁿ: +10</span>';
      } else if (fr.kind === 'search' || fr.kind === 'verify') {
        const se = fr.se, upto = fr.kind === 'verify' ? (se.found ? se.found.order + 1 : se.total) : fr.upto, onPath = new Set();
        if (se.found && (fr.kind === 'verify' || upto > se.found.order)) { (function mark(n) { if (n === se.found) { onPath.add(n); return true; } if (n.kids.some(mark)) { onPath.add(n); return true; } return false; })(se.root); }
        const maxLeaf = n => n.kids.length ? maxLeaf(n.kids[n.kids.length - 1]) : n.order, minLeaf = n => n.kids.length ? minLeaf(n.kids[0]) : n.order;
        plot.tree(ctx, se.root, { x: 20, y: 20, w: 960, h: 300 }, { kids: n => n.kids, r: 13, size: 9, text: n => String(n.s), color: n => onPath.has(n) ? GREEN : (!n.kids.length && n.order < upto) ? (n.ok ? GREEN : RED) : (minLeaf(n) < upto ? BLUE : th.muted), hl: n => onPath.has(n), visible: n => minLeaf(n) < upto || n.d <= 1 });
        plot.label(ctx, `items: ${X.SS.map((v, k) => `${String.fromCharCode(97 + k)}=${v}`).join('  ')} · level k decides item k (left = include) · node = running sum`, 20, 365, { size: 13, color: th.muted });
        if (fr.kind === 'verify' && se.found) { const parts = se.found.path.map(k => X.SS[k]); let acc = 0; parts.forEach((v, k) => { acc += v; plot.label(ctx, `${k ? '+ ' : ''}${v} → ${acc}`, 30 + k * 150, 405, { size: 18, weight: 800, mono: true, color: GREEN }); }); plot.label(ctx, `= ${T} ✓`, 30 + parts.length * 150, 405, { size: 20, weight: 800, mono: true, color: GREEN }); }
        head.innerHTML = `<span class="ht-pill">${fr.kind === 'search' ? 'SEARCH' : 'VERIFY'}</span><span class="ht-pill b">target ${T}</span><span class="ht-pill ${se.found ? 'g' : 'r'}">${upto} / ${se.total} leaves</span>`;
      } else if (fr.kind === 'ham') {
        const H = X.HAM, pos = [[80, 90], [250, 90], [420, 90], [80, 250], [250, 250], [420, 250]];
        [[H.good, 0], [H.bad, 500]].forEach(([ord, ox]) => {
          const r = X.verifyHamPath(H.n, H.E, ord), A = X.adj(H.n, H.E);
          H.E.forEach(([u, v]) => plot.line(ctx, [[ox + pos[u][0], pos[u][1]], [ox + pos[v][0], pos[v][1]]], th.grid, 3));
          for (let k = 0; k + 1 < ord.length; k++) { const u = ord[k], v = ord[k + 1], ok = A[u].has(v); plot.arrow(ctx, ox + pos[u][0], pos[u][1], ox + pos[v][0], pos[v][1], ok ? GREEN : RED, { w: 3, r1: 18, r2: 18, dash: ok ? null : [6, 5], label: k + 1 }); }
          pos.forEach(([x, y], v) => { plot.circle(ctx, ox + x, y, 18, BLUE, { fill: th.surface, lw: 2 }); plot.label(ctx, String(v), ox + x, y + 5, { size: 14, weight: 800, align: 'center', color: BLUE }); });
          plot.label(ctx, `${ord.join(' – ')}  ${r.ok ? '✓ valid' : '✗ not a path'}`, ox + 60, 340, { size: 16, weight: 800, mono: true, color: r.ok ? GREEN : RED });
        });
        plot.label(ctx, 'grey = graph edges · arrows = certificate order (dashed red = not an edge)', 60, 400, { size: 13, color: th.muted });
        head.innerHTML = '<span class="ht-pill">VERIFY</span><span class="ht-pill b">Hamiltonian path</span><span class="ht-pill g">O(n) check</span>';
      } else if (fr.kind === 'classes') {
        const ell = (x, y, rx, ry, c, lab, lx, ly) => { ctx.save(); ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fillStyle = VCS.rgba(c, 0.09); ctx.fill(); ctx.strokeStyle = c; ctx.lineWidth = 2.5; ctx.stroke(); ctx.restore(); plot.label(ctx, lab, lx, ly, { size: 15, weight: 800, color: c }); };
        ell(420, 225, 400, 205, PURPLE, 'EXP ⊇ PSPACE', 60, 60);
        ell(330, 240, 230, 150, BLUE, 'NP', 140, 140); ell(510, 240, 230, 150, TEAL, 'co-NP', 650, 140);
        ell(420, 260, 90, 70, GREEN, 'P', 410, 225);
        ctx.save(); ctx.beginPath(); ctx.ellipse(220, 240, 70, 50, 0, 0, Math.PI * 2); ctx.fillStyle = VCS.rgba(RED, 0.15); ctx.fill(); ctx.strokeStyle = RED; ctx.lineWidth = 2.5; ctx.stroke(); ctx.restore();
        plot.label(ctx, 'NPC', 205, 222, { size: 14, weight: 800, color: RED });
        [['3-SAT', 185, 245], ['clique', 190, 262], ['subset sum', 175, 279]].forEach(([s, x, y]) => plot.label(ctx, s, x, y, { size: 11, color: th.text }));
        [['sorting', 385, 255], ['2-SAT', 390, 272], ['max flow', 385, 289]].forEach(([s, x, y]) => plot.label(ctx, s, x, y, { size: 11, color: th.text }));
        [['factoring?', 295, 330], ['graph iso.?', 290, 200]].forEach(([s, x, y]) => plot.label(ctx, s, x, y, { size: 11, color: th.text }));
        plot.label(ctx, 'UNSAT', 600, 270, { size: 11, color: th.text });
        ctx.save(); ctx.strokeStyle = PINK; ctx.lineWidth = 2.5; ctx.setLineDash([7, 5]); ctx.beginPath(); ctx.moveTo(240, 190); ctx.lineTo(160, 120); ctx.lineTo(20, 120); ctx.lineTo(20, 420); ctx.lineTo(260, 420); ctx.lineTo(250, 290); ctx.stroke(); ctx.restore();
        plot.label(ctx, 'NP-hard (TSP opt., halting)', 30, 410, { size: 13, weight: 800, color: PINK });
        plot.table(ctx, 840, 40, [['class', 'meaning']].concat([['P', 'solve fast'], ['NP', 'verify yes'], ['co-NP', 'verify no'], ['NPC', 'hardest NP'], ['NP-hard', '≥ all NP']]), { colW: [70, 90], rowH: 30, head: true, size: 11 });
        head.innerHTML = '<span class="ht-pill">CLASSES</span><span class="ht-pill b">P ⊆ NP ∩ co-NP</span><span class="ht-pill r">NPC = NP ∩ NP-hard</span>';
      } else {
        const world = (ox, title, pnp) => {
          plot.label(ctx, title, ox + 200, 50, { size: 18, weight: 800, align: 'center', color: th.text });
          ctx.save(); ctx.beginPath(); ctx.ellipse(ox + 200, 230, 180, 140, 0, 0, Math.PI * 2); ctx.fillStyle = VCS.rgba(BLUE, 0.08); ctx.fill(); ctx.strokeStyle = BLUE; ctx.lineWidth = 2.5; ctx.stroke(); ctx.restore();
          if (pnp) { plot.label(ctx, 'P = NP = NPC', ox + 200, 235, { size: 20, weight: 800, align: 'center', color: GREEN }); plot.label(ctx, 'every checkable problem solvable fast', ox + 200, 265, { size: 12, align: 'center', color: th.muted }); plot.label(ctx, 'public-key cryptography breaks', ox + 200, 410, { size: 13, weight: 700, align: 'center', color: RED }); }
          else { ctx.save(); ctx.beginPath(); ctx.ellipse(ox + 130, 250, 70, 60, 0, 0, Math.PI * 2); ctx.fillStyle = VCS.rgba(GREEN, 0.15); ctx.fill(); ctx.strokeStyle = GREEN; ctx.lineWidth = 2; ctx.stroke(); ctx.beginPath(); ctx.ellipse(ox + 290, 230, 65, 55, 0, 0, Math.PI * 2); ctx.fillStyle = VCS.rgba(RED, 0.15); ctx.fill(); ctx.strokeStyle = RED; ctx.stroke(); ctx.restore(); plot.label(ctx, 'P', ox + 130, 255, { size: 18, weight: 800, align: 'center', color: GREEN }); plot.label(ctx, 'NPC', ox + 290, 235, { size: 18, weight: 800, align: 'center', color: RED }); plot.label(ctx, 'NP-intermediate', ox + 210, 140, { size: 12, align: 'center', color: AMBER }); plot.label(ctx, 'NP', ox + 200, 115, { size: 14, weight: 800, align: 'center', color: BLUE }); plot.label(ctx, 'NPC problems need super-polynomial time', ox + 200, 410, { size: 13, weight: 700, align: 'center', color: th.text }); }
        };
        world(60, 'If P ≠ NP (believed)', false); world(540, 'If P = NP', true);
        head.innerHTML = '<span class="ht-pill">P vs NP</span><span class="ht-pill b">open since 1971</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'input size n', 5, 60, 1, N, v => { N = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    kit.slider(ctrl, 'subset-sum target', 1, 33, 1, T, v => { T = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
