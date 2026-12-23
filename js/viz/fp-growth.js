/* VisualCS simulation — FP-growth: scan 1 ranks items into the header table, scan 2 inserts each ordered transaction into the FP-tree, node-links chain each item's nodes, an item's conditional pattern base and conditional tree are highlighted, and the full pattern list is checked against brute force (all computed by VCS.fpg) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('fp-growth', function (kit) {
    const F = VCS.fpg, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'FP-tree construction and conditional pattern bases');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    const COL = ['#2563eb', '#16a34a', '#d97706', '#7c3aed', '#dc2626', '#0891b2', '#db2777', '#65a30d', '#ea580c', '#4f46e5'];
    let minsup = 3, pick = 1, T, L, M;
    const itemCol = x => COL[T.h.items.indexOf(x) % COL.length];
    function prep() { T = F.build(F.DB, minsup); L = F.layout(T); M = F.mine(F.DB, minsup); }
    const item = () => { const its = T.h.items; return its[Math.max(0, its.length - 1 - Math.min(pick, its.length - 1))]; };
    function build() {
      prep(); const x = item();
      return [
        { s: 1, ph: 'scan1', t: 'Scan 1 — count every item', x: `Fifteen items appear in five baskets. Only those with support ≥ ${minsup} are kept, sorted by descending count: this f-list fixes the order used everywhere else.` },
        ...T.steps.map((st, i) => ({ s: 2, ph: 'insert', k: i, t: `Scan 2 — insert ${F.TIDS[i]}: ${st.o.join(' ') || '(nothing frequent)'}`, x: st.created.length === st.o.length ? 'No existing prefix matches, so a new branch is created from the root.' : st.created.length ? `The first ${st.o.length - st.created.length} item(s) follow an existing path, whose counts rise by one; the rest become new nodes.` : 'The whole transaction follows an existing path: only counts change.' })),
        { s: 3, ph: 'links', t: 'Header table and node-links', x: 'Each header entry chains every node of its item. Following the chain visits all occurrences without searching the tree.' },
        { s: 4, ph: 'cpb', t: `Conditional pattern base of ${x}`, x: `Walk up from each ${x}-node to the root. Each prefix path is weighted by the ${x}-node’s own count. The items frequent inside that base form ${x}’s conditional FP-tree, and each one extends the suffix {${x}}.` },
        { s: 5, ph: 'result', t: 'Every frequent itemset', x: `Mining every item from the bottom of the f-list gives ${M.out.length} frequent itemsets — the same as counting all subsets directly, but without generating candidates.`, end: true }
      ];
    }
    function tree(ctx, th, upto, counts, hi, dim) {
      const n = Math.max(1, L.leaves - 1), X = p => 400 + p * (560 / n), Y = d => 36 + d * Math.min(52, 330 / Math.max(1, L.depth));
      const P = id => [L.leaves === 1 ? 680 : X(L.pos[id][0]), Y(L.pos[id][1])];
      T.nodes.forEach(nd => { if (nd.id && nd.id <= upto) plot.line(ctx, [P(nd.parent), P(nd.id)], hi && hi.has(nd.id) && hi.has(nd.parent) ? AMBER : th.axis, hi && hi.has(nd.id) ? 3 : 1.4); });
      T.nodes.forEach(nd => {
        if (nd.id > upto) return; const [x, y] = P(nd.id);
        if (!nd.id) { plot.circle(ctx, x, y, 12, th.muted, { fill: th.muted }); plot.label(ctx, 'root', x, y - 18, { size: 11, align: 'center', color: th.muted }); return; }
        const on = hi && hi.has(nd.id), fade = dim && !on;
        ctx.save(); ctx.globalAlpha = fade ? 0.3 : 1; ctx.fillStyle = VCS.rgba(itemCol(nd.item), on ? 0.9 : 0.22); ctx.strokeStyle = itemCol(nd.item); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 18, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore();
        plot.label(ctx, `${nd.item}:${counts[nd.id]}`, x, y + 4, { size: 12, weight: 800, align: 'center', color: on ? '#fff' : th.text });
      });
      return P;
    }
    const low = set => set.reduce((a, b) => (T.h.items.indexOf(b) > T.h.items.indexOf(a) ? b : a));
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), H = T.h;
      head.innerHTML = `<span class="ht-pill">min_sup ${minsup}</span><span class="ht-pill b">f-list ${H.items.join(' ')}</span><span class="ht-pill g">${T.nodes.length - 1} tree nodes</span><span class="ht-pill">${M.out.length} frequent itemsets</span>`;
      const final = T.nodes.map(n => n.count);
      if (fr.ph === 'scan1') {
        const all = H.all, bw = 900 / all.length, Yb = v => 330 - v * 60;
        all.forEach((x, q) => { const v = H.cnt.get(x), ok = v >= minsup; ctx.save(); ctx.fillStyle = VCS.rgba(ok ? itemCol(x) : GREY, ok ? 0.8 : 0.4); ctx.fillRect(60 + q * bw + 6, Yb(v), bw - 12, 330 - Yb(v)); ctx.restore(); plot.label(ctx, x, 60 + q * bw + bw / 2, 350, { size: 14, weight: 800, align: 'center', color: ok ? th.text : th.muted }); plot.label(ctx, String(v), 60 + q * bw + bw / 2, Yb(v) - 6, { size: 12, align: 'center' }); });
        plot.line(ctx, [[50, Yb(minsup)], [970, Yb(minsup)]], RED, 2, [6, 4]); plot.label(ctx, `min_sup = ${minsup}`, 965, Yb(minsup) - 8, { size: 12, weight: 800, align: 'right', color: RED });
        plot.line(ctx, [[50, 330], [970, 330]], th.axis, 1);
        calc.textContent = 'header table: ' + H.items.map(x => `${x}:${H.cnt.get(x)}`).join('  '); return;
      }
      if (fr.ph === 'insert') {
        const st = T.steps[fr.k], upto = Math.max(0, ...T.steps.slice(0, fr.k + 1).flatMap(s => s.created));
        plot.table(ctx, 16, 30, [['TID', 'ordered items'], ...T.ordered.map((o, q) => [F.TIDS[q], o.join(' ')])], { colW: [70, 270], rowH: 40, head: true, size: 13, mono: true, fill: q => (q === fr.k + 1 ? VCS.rgba(AMBER, 0.2) : q > fr.k + 1 ? null : VCS.rgba(GREEN, 0.06)), color: q => (q > fr.k + 1 ? th.muted : th.text) });
        tree(ctx, th, upto, st.counts, new Set([0, ...st.touched]), false);
        calc.textContent = `${F.TIDS[fr.k]}: ${st.created.length} new node(s), ${st.touched.length - st.created.length} count(s) incremented`; return;
      }
      if (fr.ph === 'links') {
        const P = tree(ctx, th, 1e9, final, null, false);
        H.items.forEach((x, q) => { const y = 50 + q * Math.min(48, 320 / H.items.length); plot.label(ctx, `${x}  ${H.cnt.get(x)}`, 40, y + 5, { size: 14, weight: 800, mono: true, color: itemCol(x) }); let prev = [100, y]; T.links[x].forEach(id => { const p = P(id); plot.arrow(ctx, prev[0], prev[1], p[0] - 18, p[1], itemCol(x), { w: 1.2, dash: [4, 4] }); prev = [p[0] + 18, p[1]]; }); });
        plot.label(ctx, 'header table', 20, 24, { size: 12, weight: 800, color: th.muted }); calc.textContent = H.items.map(x => `${x}: ${T.links[x].length} node(s)`).join(' · '); return;
      }
      if (fr.ph === 'cpb') {
        const x = item(), ids = T.links[x], hi = new Set(); ids.forEach(id => { let c = id; while (c > 0) { hi.add(c); c = T.nodes[c].parent; } hi.add(0); });
        tree(ctx, th, 1e9, final, hi, true);
        const base = F.cpb(T, x), lg = M.log.find(l => l.suffix.length === 1 && l.suffix[0] === x), pats = M.out.filter(o => low(o.set) === x);
        plot.label(ctx, `conditional pattern base of ${x}`, 20, 40, { size: 14, weight: 800, color: AMBER });
        (base.length ? base.map(b => `{${b.path.join(' ')}} : ${b.count}`) : ['∅ (no prefix)']).forEach((s, q) => plot.label(ctx, s, 30, 68 + q * 24, { size: 14, mono: true }));
        const y2 = 90 + Math.max(1, base.length) * 24; plot.label(ctx, 'conditional FP-tree items', 20, y2, { size: 14, weight: 800, color: PURPLE });
        plot.label(ctx, lg && lg.cond.length ? lg.cond.filter(c => c[1] >= minsup).map(c => `${c[0]}:${c[1]}`).join('  ') || '∅' : '∅', 30, y2 + 26, { size: 14, mono: true });
        plot.label(ctx, `patterns ending in ${x}`, 20, y2 + 66, { size: 14, weight: 800, color: GREEN });
        const txt = pats.map(o => `{${o.set.join(' ')}}:${o.sup}`); for (let q = 0; q < txt.length; q += 3) plot.label(ctx, txt.slice(q, q + 3).join('  '), 30, y2 + 92 + (q / 3) * 22, { size: 12.5, mono: true });
        calc.textContent = `${ids.length} node(s) of ${x} → ${base.length} prefix path(s) → ${pats.length} pattern(s) with ${x} as least-frequent item`; return;
      }
      const groups = {}; M.out.forEach(o => { const s = o.set[0]; (groups[s] = groups[s] || []).push(o); });
      const keys = [...H.items].reverse(); keys.forEach((k, q) => { const y = 40 + q * Math.min(52, 340 / keys.length); plot.label(ctx, k, 30, y, { size: 16, weight: 800, color: itemCol(k) }); const g = M.out.filter(o => low(o.set) === k); plot.label(ctx, g.map(o => `{${o.set.slice().sort((a, b) => H.items.indexOf(a) - H.items.indexOf(b)).join('')}}:${o.sup}`).join('  '), 70, y, { size: 12.5, mono: true }); });
      const br = F.brute(F.DB, minsup); calc.textContent = `FP-growth ${M.out.length} itemsets · brute-force subset counting ${br.length} · ${M.out.length === br.length ? 'identical' : 'MISMATCH'}`;
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'min_sup', 2, 4, 1, minsup, v => { minsup = v; kit.setFrames(build(), true); }, v => String(v));
    kit.slider(ctrl, 'item (from bottom of f-list)', 0, 7, 1, pick, v => { pick = v; kit.setFrames(build(), true); }, v => { const its = T ? T.h.items : []; return its.length ? its[Math.max(0, its.length - 1 - Math.min(v, its.length - 1))] : String(v); });
    return { frames: build(), render };
  });
})();
