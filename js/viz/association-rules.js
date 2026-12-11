/* VisualCS simulation — generating and filtering association rules (support, confidence, lift) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('association-rules', function (kit) {
    const A = VCS.algo, B = A.basket, T = B.tx.map(t => t[1]), N = T.length;
    const res = A.apriori(T, 2), all = A.rules(res, N);
    const f = x => VCS.fmt(x, 3), s = x => '{' + x.join(',') + '}';
    let minConf = 0.7, minLift = 1.0, sortBy = 'lift';
    const box = kit.h('div', { style: 'padding:.4rem .6rem' }); kit.stage.appendChild(box);
    const ctrl = kit.h('div', { class: 'sliders' }); kit.below.appendChild(ctrl);
    const S = ['I1', 'I2', 'I5'];
    const fromS = all.filter(r => r.X.concat(r.Y).sort().join() === S.join());
    const bar = (v, max, col) => `<span style="display:inline-block;width:${Math.min(1, v / max) * 90}px;height:9px;border-radius:5px;background:${col};vertical-align:middle;margin-right:.4rem"></span>`;
    const liftChip = l => `<span class="chip ${l > 1.01 ? 'ok' : l < 0.99 ? 'bad' : 'warn'}">${f(l)} ${l > 1.01 ? '↑ positive' : l < 0.99 ? '↓ negative' : '≈ independent'}</span>`;
    const frames = [
      { s: 0, t: 'Start from a frequent itemset', x: `{I1, I2, I5} (Bread, Milk, Eggs) appears in ${res.count(S)} of ${N} baskets — support ${f(res.count(S) / N)}. Any rule built from it automatically meets min_sup.`, v: 'set' },
      { s: 1, t: 'Enumerate every antecedent → consequent split', x: 'Each non-empty proper subset can be the “if” part: 2³ − 2 = 6 rules.', v: 'split' },
      { s: 2, t: 'Confidence = support(X ∪ Y) / support(X)', x: 'Small antecedents that are always followed by the rest get 100% confidence.', v: 'conf' },
      { s: 3, t: 'Lift = confidence / support(Y)', x: 'Lift corrects for how common the consequent already is. Milk (I2) is in 7 of 9 baskets, so even 100% confidence → Milk gives only a modest lift.', v: 'lift' },
      { s: 4, t: 'Filter and rank ALL rules from every frequent itemset', x: 'Use the sliders: rules must have confidence ≥ min_conf and lift ≥ min_lift.', v: 'all' }
    ];
    function render(i, fr) {
      const sx = r => res.count(r.X), sy = r => res.count(r.Y);
      if (fr.v === 'set') box.innerHTML = `<div class="sim-cap">Baskets containing {I1, I2, I5}</div><div class="table-wrap"><table class="data"><tbody>${B.tx.map(t => `<tr class="${S.every(x => t[1].includes(x)) ? 'hl' : ''}"><td>${t[0]}</td><td>${t[1].map(x => `${x} <span class="faint">${B.names[x]}</span>`).join(', ')}</td></tr>`).join('')}</tbody></table></div>`;
      else if (fr.v === 'split' || fr.v === 'conf' || fr.v === 'lift') {
        box.innerHTML = `<div class="sim-cap">Rules from {I1, I2, I5}</div><div class="table-wrap"><table class="data"><thead><tr><th>Rule</th><th class="num">count(X)</th>${fr.v !== 'split' ? '<th>confidence</th>' : ''}${fr.v === 'lift' ? '<th class="num">count(Y)</th><th>lift</th>' : ''}</tr></thead><tbody>${fromS.map(r => `<tr><td>${s(r.X)} → ${s(r.Y)}</td><td class="num">${sx(r)}</td>${fr.v !== 'split' ? `<td>${bar(r.conf, 1, VCS.color('p'))}${r.n}/${sx(r)} = ${f(r.conf)}</td>` : ''}${fr.v === 'lift' ? `<td class="num">${sy(r)}</td><td>${liftChip(r.lift)}</td>` : ''}</tr>`).join('')}</tbody></table></div>`;
      } else {
        const list = all.filter(r => r.conf >= minConf - 1e-9 && r.lift >= minLift - 1e-9).sort((a, b) => b[sortBy] - a[sortBy] || b.conf - a.conf);
        box.innerHTML = `<div class="sim-cap">${list.length} of ${all.length} rules pass (min_conf = ${f(minConf)}, min_lift = ${f(minLift)}), sorted by ${sortBy}</div><div class="table-wrap"><table class="data"><thead><tr><th>Rule</th><th class="num">support</th><th>confidence</th><th>lift</th></tr></thead><tbody>${list.map(r => `<tr><td>${s(r.X)} → ${s(r.Y)} <span class="faint">${r.X.map(x => B.names[x]).join('+')} → ${r.Y.map(x => B.names[x]).join('+')}</span></td><td class="num">${f(r.sup)}</td><td>${bar(r.conf, 1, VCS.color('p'))}${f(r.conf)}</td><td>${liftChip(r.lift)}</td></tr>`).join('') || '<tr><td colspan="4" class="faint">No rule passes — lower the thresholds.</td></tr>'}</tbody></table></div>`;
      }
    }
    kit.slider(ctrl, 'min_conf', 0, 1, 0.05, minConf, v => { minConf = v; kit.goTo(4); kit.rerender(); }, v => v.toFixed(2));
    kit.slider(ctrl, 'min_lift', 0, 2.5, 0.05, minLift, v => { minLift = v; kit.goTo(4); kit.rerender(); }, v => v.toFixed(2));
    kit.caption('Sort by');
    kit.button('lift', () => { sortBy = 'lift'; kit.goTo(4); kit.rerender(); });
    kit.button('confidence', () => { sortBy = 'conf'; kit.goTo(4); kit.rerender(); });
    kit.button('support', () => { sortBy = 'sup'; kit.goTo(4); kit.rerender(); });
    return { frames, render };
  });
})();
