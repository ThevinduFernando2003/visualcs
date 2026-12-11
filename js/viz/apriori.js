/* VisualCS simulation — Apriori level-by-level: join, prune, count, filter */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('apriori', function (kit) {
    const A = VCS.algo, B = A.basket, T = B.tx.map(t => t[1]);
    let minSup = 2, res;
    const wrap = kit.h('div', { class: 'grid', style: 'grid-template-columns:minmax(0,1fr) minmax(0,1.6fr);gap:1rem;padding:.4rem' });
    const left = kit.h('div'), right = kit.h('div');
    wrap.append(left, right); kit.stage.appendChild(wrap);
    const ctrl = kit.h('div', { class: 'sliders' }); kit.below.appendChild(ctrl);
    const s = set => '{' + set.join(',') + '}';
    const contains = (t, set) => set.every(i => t.includes(i));

    function build() {
      res = A.apriori(T, minSup);
      const f = [];
      res.levels.forEach(l => {
        if (l.k === 1) {
          f.push({ s: 0, t: 'Scan 1: count every single item (C₁)', x: 'Each transaction is read once and every item’s counter incremented.', l, view: 'C', hiSet: null });
          f.push({ s: 1, t: `Keep items with count ≥ ${minSup} (L₁)`, x: `${l.C.length - l.L.length} item(s) dropped; ${l.L.length} frequent items remain.`, l, view: 'L' });
        } else {
          f.push({ s: 2, t: `Join L${l.k - 1} ⋈ L${l.k - 1} → raw C${l.k}`, x: l.joined.length ? `Pairs of frequent ${l.k - 1}-itemsets sharing their first ${l.k - 2} item(s) are combined: ${l.joined.length} raw candidate(s).` : 'No two sets can be joined — the search ends.', l, view: 'J' });
          if (l.joined.length) f.push({ s: 3, t: `Prune C${l.k} with the Apriori property`, x: l.pruned.length ? `${l.pruned.length} candidate(s) removed <b>without counting</b> because a ${l.k - 1}-subset is not frequent.` : `Every ${l.k - 1}-subset of every candidate is frequent — nothing to prune.`, l, view: 'P' });
          if (l.C.length) {
            f.push({ s: 4, t: `Scan ${l.k}: count support of C${l.k}`, x: `Each transaction is checked for every remaining candidate. Highlighted rows contain ${s(l.C[0].set)}.`, l, view: 'C', hiSet: l.C[0].set });
            f.push({ s: 5, t: l.L.length ? `Keep frequent ${l.k}-itemsets (L${l.k})` : `L${l.k} is empty — stop`, x: l.L.length ? `${l.L.length} itemset(s) reach min_sup = ${minSup}.` : 'No candidate reaches minimum support, so no larger itemset can be frequent.', l, view: 'L' });
          }
        }
      });
      const all = res.levels.flatMap(l => l.L);
      f.push({ s: 5, t: `Done: ${all.length} frequent itemsets`, x: 'These become the input to association-rule generation.', view: 'ALL' });
      return f;
    }
    function render(i, f) {
      const hi = f.hiSet;
      left.innerHTML = `<div class="sim-cap">Transactions (N = ${T.length})</div><div class="table-wrap"><table class="data"><thead><tr><th>TID</th><th>Items</th></tr></thead><tbody>${B.tx.map(t => `<tr class="${hi && contains(t[1], hi) ? 'hl' : ''}"><td>${t[0]}</td><td>${t[1].map(it => `<span title="${B.names[it]}">${it}</span>`).join(', ')}</td></tr>`).join('')}</tbody></table></div><p class="faint" style="font-size:.82rem">${Object.entries(B.names).map(([k, v]) => `${k} ${v}`).join(' · ')}</p>`;
      const l = f.l;
      let html = '';
      if (f.view === 'ALL') {
        html = res.levels.filter(x => x.L.length).map(x => `<div class="sim-cap">L${x.k}</div><div class="row">${x.L.map(c => `<span class="chip tp">${s(c.set)} : ${c.n}</span>`).join('')}</div>`).join('');
      } else if (f.view === 'J') {
        html = `<div class="sim-cap">Join: L${l.k - 1} ⋈ L${l.k - 1}</div><div class="row mb-1">${res.levels[l.k - 2].L.map(c => `<span class="chip">${s(c.set)}</span>`).join('')}</div><div class="sim-cap">Raw C${l.k}</div><div class="row">${l.joined.map(c => `<span class="chip tp">${s(c)}</span>`).join('') || '<span class="faint">none</span>'}</div>`;
      } else if (f.view === 'P') {
        html = `<div class="sim-cap">Prune: check every ${l.k - 1}-subset against L${l.k - 1}</div><div class="table-wrap"><table class="data"><thead><tr><th>Candidate</th><th>${l.k - 1}-subsets</th><th>Verdict</th></tr></thead><tbody>${l.joined.map(c => { const p = l.pruned.find(x => x.set.join() === c.join()); return `<tr><td>${s(c)}</td><td>${c.map((_, i2) => s(c.filter((__, j) => j !== i2))).join(' ')}</td><td>${p ? `<span class="bad">✘ pruned — ${s(p.bad)} not frequent</span>` : '<span class="ok">✔ keep</span>'}</td></tr>`; }).join('')}</tbody></table></div>`;
      } else {
        const showL = f.view === 'L';
        html = `<div class="sim-cap">${showL ? 'L' : 'C'}${l.k} — support counts (min_sup = ${minSup})</div><div class="table-wrap"><table class="data"><thead><tr><th>Itemset</th><th class="num">Count</th><th class="num">Support</th><th>Status</th></tr></thead><tbody>${l.C.map(c => { const ok = c.n >= minSup; return `<tr class="${hi && c.set.join() === hi.join() ? 'hl' : ''}"><td>${s(c.set)}</td><td class="num">${c.n}</td><td class="num">${VCS.fmt(c.n / T.length, 3)}</td><td>${showL ? (ok ? '<span class="ok">✔ frequent</span>' : '<span class="bad">✘ below min_sup</span>') : '—'}</td></tr>`; }).join('')}</tbody></table></div>`;
      }
      right.innerHTML = html;
    }
    kit.slider(ctrl, 'min_sup', 1, 5, 1, minSup, v => { minSup = v; kit.setFrames(build()); });
    const frames = build();
    return { frames, render };
  });
})();
