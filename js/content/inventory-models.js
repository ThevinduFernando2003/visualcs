/* VisualCS content — Inventory models: why stock is held, cost components (ordering, holding, shortage, purchase), the EOQ model with its cost curve, orders per year and cycle time, quantity discounts (price breaks), EOQ with planned shortages, the economic batch (production) quantity, safety stock and reorder level under uncertain lead-time demand, multi-item models with a resource constraint (Lagrange), and the single-period newsvendor model with discrete and normal demand (sections A–M). Simulation: js/viz/inventory-models.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('inventory-models', {
    tagline: 'Order too often and you drown in ordering costs. Order too much and stock eats money on the shelf. The <b>EOQ</b> √(2DS/H) balances the two exactly. Extensions add <b>discounts</b>, <b>shortages</b>, <b>production runs</b>, <b>safety stock</b> for uncertain demand, and the one-shot <b>newsvendor</b> decision for perishable goods.',
    A: {
      what: '<p>Inventory buffers supply against demand. The relevant <b>costs</b> are:</p><ul><li><b>ordering / set-up cost</b> S per order;</li><li><b>holding (carrying) cost</b> H per unit per year, often i × price: capital, storage, insurance, obsolescence;</li><li><b>shortage cost</b> B per unit short per year, or per lost sale;</li><li><b>purchase cost</b> D × price.</li></ul><p><b>EOQ model</b> (Harris, 1913): constant demand D per year, instant replenishment, no shortages. The stock follows a sawtooth from Q down to 0. Annual cost TC(Q) = (D/Q)S + (Q/2)H (+ D·price). Setting dTC/dQ = 0 gives <b>Q* = √(2DS/H)</b>. At Q* the ordering and holding costs are <b>equal</b>. Then the number of orders is D/Q*, the cycle time is Q*/D, and TC* = √(2DSH). The cost curve is flat near Q*, so the model is robust to small errors.</p><p><b>Extensions</b>:</p><ul><li><b>Quantity discounts</b>: for each price break, compute the EOQ with H = i·price. If it lies below the break’s minimum, raise it to the minimum. If it lies above the range, that price is infeasible. Compare total costs <i>including purchase cost</i>.</li><li><b>Planned shortages (backorders)</b>: Q* = √(2DS/H · (H + B)/B). The maximum inventory is Q*·B/(H + B), and the rest is backordered. Cheap shortages mean larger backorders.</li><li><b>Economic batch quantity (EBQ / production order quantity)</b>: items arrive at rate P &gt; D while production runs. Q* = √(2DS / (H(1 − D/P))), and the maximum inventory is Q(1 − D/P).</li><li><b>Safety stock and reorder level</b>: if lead-time demand ~ N(μ<sub>L</sub>, σ<sub>L</sub>), then SS = z·σ<sub>L</sub> for the service level, and the reorder level ROL = μ<sub>L</sub> + SS.</li><li><b>Multi-item with a constraint</b> (space, budget): use Lagrange multipliers. Q<sub>i</sub> = √(2D<sub>i</sub>S<sub>i</sub>/(H<sub>i</sub> + 2λa<sub>i</sub>)).</li><li><b>Newsvendor (single period)</b>: unsold items are salvaged and unmet demand is lost. Order the smallest Q with F(Q) ≥ <b>critical ratio</b> c<sub>u</sub>/(c<sub>u</sub> + c<sub>o</sub>), where c<sub>u</sub> = price − cost is the underage cost and c<sub>o</sub> = cost − salvage the overage cost.</li></ul>',
      why: 'Inventory is often a firm’s largest current asset. Too little stops production and loses sales. Too much ties up cash and spoils. Simple formulas save real money and give staff a defensible ordering rule.',
      problem: 'Decide how much to order (Q) and when to order (reorder level) to minimise total inventory cost or maximise expected profit.',
      where: 'Purchasing in factories and shops, hospital supplies, spare parts, production batching, fresh food and newspapers (newsvendor), fashion and seasonal goods.',
      happens: 'Estimate D, S, H (and B, P, price breaks, demand distribution) → choose the model → compute Q* and the cycle → add safety stock for uncertain lead-time demand → check discounts or constraints → monitor and update.',
      model: '<b>Filling a car’s fuel tank:</b> stopping every day wastes time (ordering cost). Carrying a huge extra tank costs money (holding). The best fill size balances the two. You refuel when the gauge reaches a reserve (the reorder level) that covers the drive to the station, plus a bit extra for traffic (safety stock).',
      outcomes: ['Identify inventory cost components.', 'Derive and apply the EOQ, orders per year and cycle time.', 'Evaluate quantity discounts.', 'Apply EOQ with shortages and the EBQ model.', 'Compute safety stock and reorder levels.', 'Solve single-period problems with the critical ratio.']
    },
    B: {
      title: 'An automobile factory buying a component',
      story: 'An automobile plant uses 5,400 units of a purchased component a year. Each order costs Rs 250 in paperwork and transport, and holding one unit for a year costs Rs 30. The buyer used to order monthly (450 units): 12 orders cost Rs 3,000 and an average stock of 225 cost Rs 6,750, Rs 9,750 in total. The EOQ √(2·5400·250/30) = 300 units gives 18 orders a year, one every 20 days, for Rs 4,500 + Rs 4,500 = Rs 9,000. Later a supplier offers lower prices for big orders. Comparing total cost including purchase price, a 4,000-unit order at the lowest price wins despite higher holding cost. A fish stall nearby faces a different problem: fish not sold today is sold for drying at a loss. With profit 60 per kg on a sale and loss 20 per kg on leftovers, it should stock to the 75th percentile of demand, 534 kg.',
      life: [['⛽', 'Fuel tank size vs trips to the station', 'EOQ trade-off.'], ['🧻', 'Bulk-buying toilet paper for a discount', 'Price breaks.'], ['📰', 'How many newspapers to print today', 'Newsvendor.'], ['🧯', 'A spare reserve for delays', 'Safety stock.'], ['🏭', 'Producing gears in batches', 'EBQ.']],
      tech: [['ERP / MRP systems (SAP)', 'Reorder points, lot sizing', ''], ['Excel Solver', 'Multi-item constraints', ''], ['Python (SciPy stats)', 'Service levels, newsvendor', ''], ['Barcode / RFID', 'Inventory tracking', '']],
      map: [['Trips to station', 'D/Q orders', ''], ['Tank size', 'Q', ''], ['Reserve on the gauge', 'Reorder level', ''], ['Extra for traffic', 'Safety stock', ''], ['Unsold newspapers', 'Overage cost', '']],
      reality: 'EOQ assumes steady demand and known costs. Holding costs are often underestimated (obsolescence, damage), and lean systems treat set-up cost as something to reduce, which shrinks Q*.'
    },
    C: {
      intro: 'The sawtooth, the cost curve and the formulas.',
      math: `<div class="formula">TC(Q) = (D/Q)·S + (Q/2)·H &nbsp;→&nbsp; Q* = √(2DS/H), &nbsp; N = D/Q*, &nbsp; T = Q*/D, &nbsp; TC* = √(2DSH)</div>
        <div class="formula">shortages: Q* = √(2DS/H · (H + B)/B), I<sub>max</sub> = Q*·B/(H + B) &nbsp;·&nbsp; EBQ: Q* = √(2DS / (H(1 − D/P))), I<sub>max</sub> = Q(1 − D/P)</div>
        <div class="formula">ROL = μ<sub>L</sub> + zσ<sub>L</sub> &nbsp;·&nbsp; newsvendor: F(Q*) ≥ c<sub>u</sub>/(c<sub>u</sub> + c<sub>o</sub>), c<sub>u</sub> = p − c, c<sub>o</sub> = c − s</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Inventory model family', desc: 'EOQ and its extensions.',
        nodes: [['e', 440, 10, 220, 56, 'EOQ', '√(2DS/H)', 'blue'], ['d', 20, 120, 200, 56, 'Quantity discounts', 'compare incl. price', 'purple'], ['s', 240, 120, 200, 56, 'Planned shortages', 'B backorder cost', 'red'], ['p', 460, 120, 200, 56, 'EBQ', 'production rate P', 'amber'], ['ss', 680, 120, 200, 56, 'Safety stock / ROL', 'zσ_L', 'green'], ['n', 900, 120, 190, 56, 'Newsvendor', 'critical ratio', 'teal']],
        edges: [['e', 'd', ''], ['e', 's', ''], ['e', 'p', ''], ['e', 'ss', ''], ['e', 'n', 'single period']]
      },
      legend: [['blue', 'Base model'], ['purple', 'Price'], ['red', 'Shortage'], ['amber', 'Production'], ['green', 'Uncertainty']]
    },
    D: {
      intro: 'Drag the order quantity Q and watch the sawtooth and the cost curve: ordering cost falls, holding cost rises, and the total is lowest where they cross at the EOQ. Then compare price breaks, see the shortage and production-batch sawtooths, and find the newsvendor quantity from the cumulative demand.',
      whatif: 'Double the ordering cost S. By how much does the EOQ grow? (Answer: by √2.) Set Q at 80% of EOQ: how much extra cost does that add?',
      reality: 'Real demand varies, so firms combine EOQ-type lot sizes with reorder points or periodic reviews and adjust safety stock to service-level targets.'
    },
    E: [
      ['Costs & sawtooth', 'Order, hold, short.', 'Model.', 'avg stock Q/2', 'D, S, H', 'Sawtooth', 'EOQ.'],
      ['EOQ', 'Ordering = holding.', 'Optimum.', 'Q* = 300', 'D, S, H', 'Q*, N, T', 'Discounts.'],
      ['Quantity discounts', 'Price breaks.', 'Purchase cost matters.', 'best Q = 4,000', 'Breaks', 'Cheapest Q', 'Shortages.'],
      ['Shortages & EBQ', 'Backorders, production.', 'Variants.', 'Q = 232, EBQ = 3,944', 'B, P', 'Q, I_max', 'Uncertainty.'],
      ['Safety stock & ROL', 'Service level.', 'Uncertain lead time.', 'SS = 1.645·300', 'μ_L, σ_L', 'ROL', 'Single period.'],
      ['Newsvendor', 'Critical ratio.', 'Perishables.', 'CR = 0.75 → 534 kg', 'p, c, s, F', 'Q*', 'Done.']
    ],
    F: [
      { term: 'EOQ', alias: ['eoq', 'economic order quantity', 'wilson formula', 'harris model', 'order quantity', 'lot size'], def: 'Order size minimising ordering + holding cost for constant demand.', purpose: 'How much to order.', how: 'Q* = √(2DS/H).', example: 'D = 5,400, S = 250, H = 30 → 300 units.', related: 'Calculus', deep: '<p>The cost curve is flat near Q*: ordering 20% below Q* adds only about 2.5% to cost.</p>' },
      { term: 'Inventory costs', alias: ['ordering cost', 'setup cost', 'holding cost', 'carrying cost', 'shortage cost', 'stockout cost', 'purchase cost'], def: 'The cost elements traded off in inventory decisions.', purpose: 'Build the objective.', how: 'Order cost per order, holding per unit-year, shortage per unit.', example: 'Carrying 20% of price per year.', related: 'Accounting', deep: '<p>Holding cost includes capital, storage, insurance, handling, obsolescence.</p>' },
      { term: 'Quantity discount', alias: ['quantity discount', 'price break', 'all-units discount', 'discount offer'], def: 'Lower unit price for larger orders.', purpose: 'Decide if a big order pays.', how: 'EOQ per price, adjust to break, compare TC with purchase cost.', example: 'Rs 9 at ≥ 4,000 units wins.', related: 'EOQ', deep: '<p>Only the lowest feasible EOQ and the break points of cheaper prices need checking.</p>' },
      { term: 'EOQ with shortages', alias: ['planned shortages', 'backorder', 'backorder model', 'maximum shortage', 'maximum inventory', 'shortage period'], def: 'EOQ when backorders are allowed at cost B per unit-year.', purpose: 'Allow cheap waiting.', how: 'Q* = √(2DS/H · (H + B)/B).', example: 'D 7,200, S 1,500, H 500, B 2,000 → Q 232, I_max 186, shortage 46.', related: 'Service level', deep: '<p>B → ∞ recovers the basic EOQ.</p>' },
      { term: 'Economic batch quantity', alias: ['ebq', 'economic batch quantity', 'economic production quantity', 'epq', 'production order quantity', 'production rate'], def: 'Lot size when items arrive gradually at production rate P.', purpose: 'In-house production runs.', how: 'Q* = √(2DS/(H(1 − D/P))).', example: 'D 14,000, P 35,000, S 500, H 1.5 → 3,944.', related: 'Production planning', deep: '<p>Maximum inventory is Q(1 − D/P) because demand consumes stock during the run.</p>' },
      { term: 'Safety stock and reorder level', alias: ['safety stock', 'buffer stock', 'reorder level', 'reorder point', 'rol', 'service level', 'lead time demand', 'z value'], def: 'Extra stock to cover demand variability during lead time; reorder when stock hits ROL.', purpose: 'Avoid stockouts.', how: 'SS = zσ_L, ROL = μ_L + SS.', example: 'σ = 300, 95% → SS 493, ROL 2,493.', related: 'Normal distribution', deep: '<p>Doubling the service level from 95% to 99% raises z from 1.645 to 2.326.</p>' },
      { term: 'Newsvendor model', alias: ['newsvendor', 'newsboy', 'single period', 'critical ratio', 'critical fractile', 'underage cost', 'overage cost', 'perishable'], def: 'One-time order with uncertain demand; leftovers salvaged.', purpose: 'Perishable or seasonal goods.', how: 'Smallest Q with F(Q) ≥ c_u/(c_u + c_o).', example: 'Fish: CR 0.75 → 500 + 0.674·50 = 534 kg.', related: 'Decision analysis', deep: '<p>Marginal analysis: stock one more unit while P(D ≥ Q) · c_u > P(D < Q) · c_o.</p>' }
    ],
    G: function () {
      const A = VCS.aor, D = A.DATA, e = D.eoq, q = A.eoq(e.D, e.S, e.H), c = A.invCost(e.D, e.S, e.H, q), m = A.invCost(e.D, e.S, e.H, 450), ds = A.discounts(D.disc.D, D.disc.S, D.disc.i, D.disc.breaks), sh = A.eoqShort(D.short.D, D.short.S, D.short.H, D.short.B), eb = A.ebq(D.ebq.D, D.ebq.S, D.ebq.H, D.ebq.P), ss = A.safety(300, 0.95), nb = A.newsvendor(D.bread), nf = A.newsvendor(D.fish);
      return {
        intro: 'Component: D = 5,400/yr, S = Rs 250, H = Rs 30. Then price breaks, shortages, a production batch, safety stock and two newsvendor problems.',
        steps: [
          ['EOQ', `<div class="calc">Q* = √(2·5400·250/30) = √90,000 = <span class="hl">${q}</span> · N = ${e.D / q} orders · T = 365/${e.D / q} = ${(365 / (e.D / q)).toFixed(1)} days</div>`],
          ['Cost check', `<div class="calc">ordering ${c.order} + holding ${c.hold} = ${c.total} (monthly orders of 450: ${m.order} + ${m.hold} = ${m.total})</div>`],
          ['Quantity discounts', `<div class="calc">${ds.rows.map(r => `Rs ${r.price}: EOQ ${r.eoq.toFixed(0)}${r.feasible ? '' : ` → Q = ${r.Q}`}, TC = ${r.total.toFixed(0)}`).join('<br>')}<br>best: Q = <span class="hl">${ds.best.Q.toFixed(0)}</span></div>`],
          ['Planned shortages', `<div class="calc">Q* = √(2·7200·1500/500 · 2500/2000) = ${sh.Q.toFixed(1)} · I_max = ${sh.Imax.toFixed(1)} · max shortage = ${sh.Smax.toFixed(1)}</div>`],
          ['Production batch', `<div class="calc">EBQ = √(2·14000·500 / (1.5·(1 − 0.4))) = ${eb.Q.toFixed(0)} · cycle ${(eb.cycle * 365).toFixed(0)} days</div>`],
          ['Safety stock', `<div class="calc">z₀.₉₅ = ${ss.z.toFixed(3)} · SS = ${ss.ss.toFixed(1)} · ROL = 2000 + SS = ${(2000 + ss.ss).toFixed(1)}</div>`],
          ['Newsvendor', `<div class="calc">bread: c_u = 3, c_o = 4, CR = ${nb.cr.toFixed(4)} → cumulative ${nb.cum.slice(0, 4).join(', ')} → Q = <span class="hl">${nb.Q}</span><br>fish: CR = ${nf.cr} → z = ${nf.z.toFixed(4)} → Q = ${nf.Q.toFixed(1)} kg</div>`]
        ],
        result: `<p>The EOQ of ${q} units costs Rs ${c.total}, against Rs ${m.total} for monthly ordering. The discount makes ${ds.best.Q.toFixed(0)}-unit orders cheapest overall. Allowing backorders gives Q = ${sh.Q.toFixed(0)}. Stock ${nb.Q} bread packets and ${nf.Q.toFixed(0)} kg of fish.</p>`,
        interpret: 'At the EOQ, ordering cost equals holding cost, and the total is insensitive to small errors in Q. Discounts can outweigh higher holding because purchase cost dominates. In the newsvendor problem a cheap leftover (high salvage) pushes the order up, and a costly leftover pushes it down.',
        tryit: ['D = 9,000, S = 100, H = 0.2 (20% of $1). EOQ?', '<div class="calc">√(2·9000·100/0.2) = <span class="hl">3,000</span></div>'],
        verify: { eoq: [q, e.D / q, c.total, m.total], disc: [+ds.best.Q.toFixed(0), +ds.best.total.toFixed(0)], short: [+sh.Q.toFixed(2), +sh.Imax.toFixed(2), +sh.Smax.toFixed(2)], ebq: +eb.Q.toFixed(1), ss: +ss.ss.toFixed(1), bread: [+nb.cr.toFixed(4), nb.Q], fish: +nf.Q.toFixed(1) }
      };
    },
    H: {
      tables: [
        { title: 'Model comparison', head: ['Model', 'Assumption', 'Q*', 'Extra output'], rows: [['EOQ', 'Constant demand, instant delivery', '√(2DS/H)', 'N, T, TC'], ['Discounts', 'Price depends on Q', 'EOQ per price, adjusted', 'Compare TC incl. price'], ['Shortages', 'Backorders at cost B', '√(2DS/H·(H+B)/B)', 'I_max, max shortage'], ['EBQ', 'Production rate P > D', '√(2DS/(H(1−D/P)))', 'Run time, I_max'], ['Newsvendor', 'One period, random demand', 'F(Q) ≥ c_u/(c_u+c_o)', 'Expected profit']] },
        { title: 'Service level → z', head: ['Service level', '90%', '95%', '97.5%', '99%'], rows: [['z', '1.282', '1.645', '1.960', '2.326']] }
      ],
      choose: { options: ['EOQ', 'Newsvendor', 'EBQ'], questions: [['A bakery deciding today’s croissants', [0, 3, 0], [0, 1, 0], 'Perishable, single period.'], ['A plant producing its own gears in runs', [1, 0, 3], [0, 0, 1], 'Production rate.'], ['A shop reordering steady-selling batteries', [3, 0, 0], [1, 0, 0], 'Repeated orders.']] }
    },
    I: {
      adv: [['Simple closed forms', 'Easy to apply.'], ['Robust', 'Flat cost curve near Q*.'], ['Extensible', 'Discounts, shortages, production.'], ['Clear trade-offs', 'Explains why.']],
      dis: [['Constant demand assumption', 'Rarely exact.'], ['Cost estimates uncertain', 'Especially H and B.'], ['Ignores capacity', 'Unless added.']],
      lim: [['Lumpy demand', 'Use MRP / DP lot sizing.'], ['Multi-echelon chains', 'More complex models.'], ['Correlated items', 'Joint replenishment.']],
      apps: [['Manufacturing purchasing', ''], ['Retail', ''], ['Hospitals', ''], ['Fresh food', '']]
    },
    J: {
      defs: [['EOQ', `Order size minimising ${kw('ordering + holding')} cost: ${kw('√(2DS/H)')}.`], ['Safety stock', `Extra stock ${kw('zσ_L')} protecting against ${kw('lead-time demand variability')}.`], ['Critical ratio', `${kw('c_u/(c_u + c_o)')}: the newsvendor ${kw('service level')} at which to stock.`]],
      two: [['Why are ordering and holding cost equal at EOQ?', '<p>dTC/dQ = −DS/Q² + H/2 = 0 ⇔ DS/Q = QH/2.</p>'], ['Why include purchase cost with discounts?', '<p>The price itself changes with Q.</p>'], ['What changes in the EBQ model?', '<p>Gradual replenishment lowers the peak stock to Q(1 − D/P).</p>']],
      five: [['Derive the EOQ and apply it to D = 5,400, S = 250, H = 30.', '<p>Q* = 300, N = 18, T ≈ 20 days, TC = 9,000.</p>'], ['Evaluate the price-break scheme.', '<p>Compare each feasible quantity’s TC including purchase cost; Q = 4,000 at Rs 58,140.</p>']],
      ten: [['Explain deterministic and probabilistic inventory models: EOQ, discounts, shortages, EBQ, safety stock and the newsvendor with examples.', '<p>Full answer.</p>']],
      numerical: [['D = 15,000, S = 125, H = 0.2·75. EOQ?', '<div class="calc">√(2·15000·125/15) = <span class="hl">500</span></div>'], ['σ_L = 100, 95% service. Safety stock?', '<div class="calc"><span class="hl">164.5</span></div>'], ['Price 180, cost 120, salvage 100. Critical ratio?', '<div class="calc">60/80 = <span class="hl">0.75</span></div>']],
      marks: '<ul class="mb-0"><li>Costs & assumptions: 2.</li><li>Derivation: 2.</li><li>Calculation: 4.</li><li>Interpretation: 2.</li></ul>',
      keywords: ['inventory', 'ordering cost', 'holding cost', 'shortage cost', 'EOQ', 'Wilson formula', 'cycle time', 'number of orders', 'quantity discount', 'price break', 'backorder', 'maximum inventory', 'EBQ', 'production rate', 'safety stock', 'reorder level', 'service level', 'lead time', 'newsvendor', 'critical ratio', 'underage', 'overage', 'salvage']
    },
    K: [
      { t: 'num', q: 'D = 5,400, S = 250, H = 30. EOQ?', a: 300, tol: 0, why: '√90,000.' },
      { t: 'mcq', q: 'At the EOQ…', o: ['Annual ordering cost equals annual holding cost', 'Holding cost is zero', 'Ordering cost is maximal', 'Purchase cost is minimal'], a: 0, why: 'Balance.', no: [null, 'No.', 'No.', 'Irrelevant.'] },
      { t: 'tf', q: 'True or false: doubling the ordering cost doubles the EOQ.', a: false, why: 'It multiplies by √2.' },
      { t: 'mcq', q: 'With quantity discounts you must compare…', o: ['Total cost including purchase cost at each feasible quantity', 'Only holding costs', 'Only the EOQ of the highest price', 'Only order counts'], a: 0, why: 'Price changes.', no: [null, 'Incomplete.', 'No.', 'No.'] },
      { t: 'num', q: 'Lead-time demand σ = 300, service level 95% (z = 1.645). Safety stock (1 d.p.)?', a: 493.5, tol: 0.2, why: 'zσ.' },
      { t: 'fill', q: 'In the newsvendor model, the order quantity satisfies F(Q) ≥ the critical ____.', a: ['ratio', 'fractile'], why: 'c_u/(c_u + c_o).' },
      { t: 'num', q: 'Price 11, cost 8, salvage 4. Critical ratio (3 d.p.)?', a: 0.429, tol: 0.002, why: '3/7.' },
      { t: 'match', q: 'Match the model.', o: [['EBQ', 'Production rate P > demand D'], ['Backorder EOQ', 'Shortage cost B per unit-year'], ['Newsvendor', 'Single period, salvage leftovers'], ['ROL', 'Lead-time demand + safety stock']], why: 'Models.' },
      { t: 'order', q: 'Order the quantity-discount procedure.', o: ['Compute EOQ at each price (H = i·price)', 'Adjust each EOQ up to its break if below', 'Discard prices whose EOQ is above the range', 'Compute total cost incl. purchase for each candidate', 'Pick the lowest total cost'], why: 'Procedure.' },
      { t: 'scn', q: 'Unsold fish salvage price rises from 100 to 115 (cost 120, price 180). The optimal order…', o: ['Increases (overage cheaper)', 'Decreases', 'Unchanged', 'Becomes zero'], a: 0, why: 'CR = 60/65 higher.', no: [null, 'No.', 'No.', 'No.'] },
      { t: 'tf', q: 'True or false: in the EBQ model the maximum inventory is less than the batch size.', a: true, why: 'Q(1 − D/P).' }
    ],
    L: { scenario: 'Explain inventory models and when to use each.', model: '<p>“Inventory trades <b>ordering</b> against <b>holding</b> cost. With steady demand, TC(Q) = (D/Q)S + (Q/2)H is minimised at the <b>EOQ</b> √(2DS/H), where the two costs are equal. For the component that gives 300 units, 18 orders a year and Rs 9,000. With <b>price breaks</b> I compare total cost including purchase cost. <b>Backorders</b> scale Q by √((H + B)/B), and in-house <b>production</b> divides H by (1 − D/P). Uncertain lead-time demand needs <b>safety stock</b> zσ and a <b>reorder level</b> μ<sub>L</sub> + zσ. For perishables the <b>newsvendor</b> orders where the cumulative demand reaches c<sub>u</sub>/(c<sub>u</sub> + c<sub>o</sub>).”</p>', checklist: ['Costs', 'EOQ', 'Discounts', 'Shortage/EBQ', 'Safety stock', 'Newsvendor'] },
    M: {
      myths: [['Bigger orders are always cheaper.', 'Holding cost grows.', ''], ['EOQ must be followed exactly.', 'Cost curve is flat near Q*.', ''], ['Discount EOQ = basic EOQ.', 'Compare with purchase cost.', ''], ['Safety stock eliminates all stockouts.', 'It sets a service level.', ''], ['Newsvendor stocks the mean demand.', 'Stocks the critical fractile.', '']],
      sheet: { def: 'Models choosing order size and timing to minimise inventory cost.', flow: 'costs → EOQ → discounts / shortages / EBQ → safety stock → newsvendor', points: ['Q* = √(2DS/H).', 'Ordering = holding at Q*.', 'Discounts: include price.', 'Shortages ×√((H+B)/B).', 'EBQ: H(1 − D/P).', 'CR = c_u/(c_u + c_o).'], keywords: ['EOQ', 'ROL', 'EBQ', 'newsvendor'], formula: 'Q* = √(2DS/H)' }
    }
  });
})();
