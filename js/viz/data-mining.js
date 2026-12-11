/* VisualCS simulation — the KDD process applied step by step to a messy churn dataset */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('data-mining', function (kit) {
    const K = VCS.kdd, f3 = x => VCS.fmt(x, 3);
    const spec = {
      w: 1100, h: 120, title: 'KDD pipeline', desc: 'Cleaning, integration, selection, transformation, mining, evaluation and presentation in sequence.',
      nodes: [['c', 10, 24, 140, 70, '1 Cleaning', '', 'red'], ['i', 166, 24, 140, 70, '2 Integration', '', 'orange'], ['s', 322, 24, 140, 70, '3 Selection', '', 'amber'], ['t', 478, 24, 150, 70, '4 Transformation', '', 'teal'], ['m', 644, 24, 140, 70, '5 Mining', '', 'p'], ['e', 800, 24, 140, 70, '6 Evaluation', '', 'green'], ['p', 956, 24, 134, 70, '7 Presentation', '', 'purple']],
      edges: [['c', 'i', ''], ['i', 's', ''], ['s', 't', ''], ['t', 'm', ''], ['m', 'e', ''], ['e', 'p', '']]
    };
    const flow = new VCS.Flow(kit.stage, spec);
    const view = kit.h('div', { style: 'padding:.4rem .9rem .9rem' });
    kit.below.appendChild(view);
    const tbl = (head, rows, mark) => `<div class="table-wrap"><table class="data"><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r, i) => `<tr class="${mark && mark(r, i) ? 'hl' : ''}">${r.map(c => `<td>${c == null ? '<span class="bad">NULL</span>' : c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    const two = (a, b) => `<div class="grid g-2">${a}${b}</div>`;
    const dupIdx = K.crm.findIndex((r, i) => K.crm.findIndex(x => x.join() === r.join()) !== i);
    const V = {
      raw: () => two(`<div><div class="sim-cap">Source A — CRM (${K.crm.length} rows)</div>${tbl(['id', 'age', 'city'], K.crm)}</div>`, `<div><div class="sim-cap">Source B — Transactions (${K.txn.length} rows)</div>${tbl(['id', 'visits/mo', 'spend (k)', 'churn'], K.txn)}</div>`),
      issues: () => two(`<div><div class="sim-cap">Problems found in CRM</div>${tbl(['id', 'age', 'city'], K.crm, (r, i) => r[1] == null || r[2] === 'colmbo' || i === dupIdx)}<p class="faint">Highlighted: missing age, misspelt city, duplicate row.</p></div>`, `<div><div class="sim-cap">Problems found in transactions</div>${tbl(['id', 'visits', 'spend', 'churn'], K.txn, r => r[2] > K.hi)}<p class="faint">IQR rule: fence = Q3 + 1.5·IQR = ${K.q3} + 1.5×${K.iqr} = ${K.hi}; spend 990 is far above it.</p></div>`),
      clean: () => two(`<div><div class="sim-cap">CRM cleaned (${K.crmC.length} rows)</div>${tbl(['id', 'age', 'city'], K.crmC, r => r[0] === 2 || r[0] === 3)}<p class="faint">Age 2 → mean ${K.meanAge}; “colmbo” → Colombo; duplicate 8 removed.</p></div>`, `<div><div class="sim-cap">Transactions cleaned (${K.txnC.length} rows)</div>${tbl(['id', 'visits', 'spend', 'churn'], K.txnC)}<p class="faint">Customer 10 removed as a data-entry outlier.</p></div>`),
      joined: () => `<div class="sim-cap">Integrated: inner join on id (${K.joined.length} customers)</div>${tbl(['id', 'age', 'city', 'visits', 'spend', 'churn'], K.joined.map(r => [r.id, r.age, r.city, r.visits, r.spend, r.churn]))}`,
      selected: () => `<div class="sim-cap">Selected task-relevant attributes for “who churns?” (id and city dropped)</div>${tbl(['age', 'visits', 'spend', 'churn'], K.joined.map(r => [r.age, r.visits, r.spend, r.churn]))}`,
      trans: () => `<div class="sim-cap">Transformed: min–max normalised visits & spend; age discretised into bands</div>${tbl(['age band', 'visits′ = (v−' + K.vmin + ')/' + (K.vmax - K.vmin), 'spend′ = (s−' + K.smin + ')/' + (K.smax - K.smin), 'churn'], K.trans.map(r => [r.ageBand, f3(r.vN), f3(r.sN), r.churn]))}`,
      mine: () => `<div class="sim-cap">Mining: candidate rules IF condition THEN churn = Y, evaluated on ${K.trans.length} customers</div>${tbl(['rule', 'covers', 'correct', 'support', 'confidence', 'recall'], K.rules.map(r => [r.name, r.cover, r.hit, f3(r.support), f3(r.confidence), f3(r.recall)]))}`,
      eval: () => `<div class="sim-cap">Evaluation: keep rules with high confidence AND recall; discard weak ones</div>${tbl(['rule', 'confidence', 'recall', 'verdict'], K.rules.map(r => [r.name, f3(r.confidence), f3(r.recall), r.confidence === 1 && r.recall === 1 ? '<span class="ok">✔ keep (best)</span>' : r.confidence < 0.6 ? '<span class="bad">✘ weak</span>' : 'possible']), (r) => r[3] && r[3].includes('keep'))}`,
      present: () => `<div class="sim-cap">Knowledge presentation</div><div class="result-box"><p style="font-size:1.1rem"><b>Customers with ≤ 3 visits per month churned in every observed case (${K.rules[1].hit}/${K.rules[1].cover}).</b></p>
        <div style="display:flex;gap:1rem;align-items:flex-end;height:120px">${[['≤ 3 visits', K.rules[1].hit, K.rules[1].cover], ['> 3 visits', K.trans.filter(r => r.visits > 3 && r.churn === 'Y').length, K.trans.filter(r => r.visits > 3).length]].map(([l, a, n]) => `<div style="text-align:center;flex:1"><div style="height:${(a / Math.max(n, 1)) * 100}px;background:var(--tp);border-radius:8px 8px 0 0"></div><small>${l}: ${a}/${n} churned</small></div>`).join('')}</div>
        <p class="mb-0 mt-1">Action: send a retention offer when a customer’s visits fall to 3 or fewer. Validate on next month’s data.</p></div>`
    };
    const frames = [
      { s: 0, t: 'Raw data from two sources', x: 'A CRM export and a transaction summary. They look fine at first glance — but are they?', a: [], v: 'raw' },
      { s: 0, t: 'Cleaning: find the problems', x: 'Profiling reveals a <b>missing</b> age, a <b>misspelt</b> city, a <b>duplicate</b> customer and an impossible <b>outlier</b> spend.', a: ['c'], v: 'issues' },
      { s: 0, t: 'Cleaning: fix them', x: `Missing age filled with the mean (${K.meanAge}); city standardised; duplicate removed; outlier dropped by the IQR rule.`, a: ['c'], v: 'clean' },
      { s: 1, t: 'Integration', x: 'Join both sources on customer id. Customer 10 has no clean transaction record, so it drops out of the inner join.', a: ['c', 'i'], v: 'joined' },
      { s: 2, t: 'Selection', x: 'For the question “who churns?”, id and city are not useful predictors here, so we keep age, visits, spend and the churn label.', a: ['s'], v: 'selected' },
      { s: 3, t: 'Transformation', x: 'Visits and spend are rescaled to [0, 1] with min–max so neither dominates; age becomes three bands for readable rules.', a: ['t'], v: 'trans' },
      { s: 4, t: 'Data mining', x: 'A rule-search algorithm evaluates candidate IF-THEN rules for churn = Y and counts how many customers each covers and gets right.', a: ['m'], v: 'mine' },
      { s: 5, t: 'Pattern evaluation', x: 'Interestingness: confidence (how often the rule is right) and recall (how many churners it catches). Age 50+ is weak; “visits ≤ 3” and “spend Age 50+ is weak; visits ≤ 3 is best.lt; 20” both catch every churner with no false alarms — they describe the same low-engagement customers.', a: ['e'], v: 'eval' },
      { s: 6, t: 'Knowledge presentation', x: 'The selected rule is presented in business language with a chart and a recommended action.', a: ['p'], v: 'present' }
    ];
    function render(i, f) { flow.setActive(f.a); view.innerHTML = V[f.v](); }
    return { frames, render };
  });
})();
