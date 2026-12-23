/* VisualCS content — management accounting: cost classification, overhead allocation, apportionment and reapportionment of service-department costs, overhead absorption rates and job costing, under/over absorption, activity-based costing vs traditional costing, marginal costing and cost–volume–profit analysis (break-even, margin of safety, target profit), and marginal vs absorption profit (sections A–M). Simulation: js/viz/cvp-costing.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /* A factory with two production departments (Machining, Assembly) and two service departments (Stores, Maintenance). */
  const DEPTS = ['Machining', 'Assembly', 'Stores', 'Maintenance'];
  const OH = [['Rent', 120000, 'floor area (m²)', [4000, 3000, 2000, 1000]], ['Machine depreciation', 90000, 'machine value (Rs.’000)', [600, 200, 100, 0]], ['Supervision', 60000, 'employees', [10, 20, 5, 5]], ['Power', 30000, 'kWh', [6000, 2000, 1000, 1000]]];
  const SERVICE = { Stores: [0.5, 0.5], Maintenance: [0.8, 0.2] }, BUDGET = { mh: 7250, lh: 9500 };
  function overheads() {
    const rows = OH.map(([n, amt, basis, w]) => { const tot = w.reduce((a, b) => a + b, 0); return { n, amt, basis, split: w.map(x => amt * x / tot) }; });
    const primary = DEPTS.map((_, j) => rows.reduce((s, r) => s + r.split[j], 0));
    const st = primary[2] * SERVICE.Stores[0], st2 = primary[2] * SERVICE.Stores[1], mt = primary[3] * SERVICE.Maintenance[0], mt2 = primary[3] * SERVICE.Maintenance[1];
    const final = [primary[0] + st + mt, primary[1] + st2 + mt2];
    return { rows, primary, reapp: { Stores: [st, st2], Maintenance: [mt, mt2] }, final, oarM: final[0] / BUDGET.mh, oarA: final[1] / BUDGET.lh };
  }
  /** Job cost card: materials, labour and absorbed overhead. */
  function job(mat = 4000, lab = 3000, mh = 20, lh = 40) { const o = overheads(), ohM = mh * o.oarM, ohA = lh * o.oarA; return { mat, lab, ohM, ohA, total: mat + lab + ohM + ohA }; }
  /** Under/over absorption in Machining: absorbed = actual hours × OAR vs actual overhead incurred. */
  function absorption(actualMH = 7500, actualOH = 185000) { const o = overheads(), absorbed = actualMH * o.oarM; return { absorbed, actualOH, diff: absorbed - actualOH, over: absorbed > actualOH }; }
  /* Activity-based costing vs a single machine-hour rate. */
  const ABC = { units: { X: 10000, Y: 2000 }, pools: [['Set-ups', 120000, 'set-ups', { X: 20, Y: 80 }], ['Inspections', 80000, 'inspections', { X: 40, Y: 60 }], ['Machining', 100000, 'machine hours', { X: 8000, Y: 2000 }]] };
  function abc() {
    const total = ABC.pools.reduce((s, p) => s + p[1], 0), mh = ABC.pools[2][3], rate = total / (mh.X + mh.Y), trad = { X: rate * mh.X, Y: rate * mh.Y };
    const pools = ABC.pools.map(([n, amt, drv, use]) => { const r = amt / (use.X + use.Y); return { n, amt, drv, rate: r, X: r * use.X, Y: r * use.Y }; });
    const act = { X: pools.reduce((s, p) => s + p.X, 0), Y: pools.reduce((s, p) => s + p.Y, 0) };
    return { total, rate, trad, pools, act, perUnit: { tradX: trad.X / ABC.units.X, tradY: trad.Y / ABC.units.Y, abcX: act.X / ABC.units.X, abcY: act.Y / ABC.units.Y } };
  }
  /* CVP: price 50, variable cost 30, fixed costs 80 000; budget 6 000 units. */
  const CVP = { p: 50, v: 30, F: 80000, budget: 6000 };
  function cvp(s = CVP, target = 60000) { const c = s.p - s.v, cs = c / s.p, beU = s.F / c, mos = s.budget - beU; return { c, cs, beU, beRev: beU * s.p, profit: c * s.budget - s.F, mos, mosPct: mos / s.budget, targetU: (s.F + target) / c, profitAt: q => c * q - s.F }; }
  /** Marginal vs absorption profit when production ≠ sales. */
  function marginalVsAbsorption(prod = 6000, sales = 5000, fixedProd = 60000, fixedAdmin = 20000, s = CVP) {
    const oar = fixedProd / prod, contrib = (s.p - s.v) * sales, marginal = contrib - fixedProd - fixedAdmin, closing = prod - sales, absorption = sales * (s.p - s.v - oar) - fixedAdmin;
    return { oar, marginal, absorption, closing, diff: absorption - marginal, check: closing * oar };
  }
  VCS.cvp = { DEPTS, OH, SERVICE, BUDGET, overheads, job, absorption, ABC, abc, CVP, cvp, marginalVsAbsorption };

  const r = v => Math.round(v).toLocaleString('en'), f2 = v => (+v.toFixed(2)).toLocaleString('en');
  VCS.defineTopic('cvp-costing', {
    tagline: 'What does one job, one product or one more unit really cost? Spread factory <b>overheads</b> fairly with <b>allocation, apportionment and absorption rates</b>, sharpen it with <b>activity-based costing</b>, and use <b>marginal costing</b> to find the <b>break-even point</b>, the <b>margin of safety</b> and the sales needed for a target profit.',
    A: {
      what: 'Management accounting supports internal decisions. Costs are classified by element (materials, labour, expenses), by behaviour (variable, fixed, semi-variable), by traceability (direct — traceable to a cost unit — vs indirect, i.e. overheads) and by function (production, administration, selling). Prime cost = direct materials + direct labour + direct expenses; production cost adds production overheads. In absorption (full) costing, production overheads are charged to products in three steps: allocation (whole items to the cost centre that incurs them), apportionment (shared costs split on a fair basis — rent by floor area, depreciation by machine value, supervision by employees, power by kWh), and reapportionment of service cost centres (stores, maintenance, canteen) to production cost centres (direct method, step-down, or reciprocal/repeated distribution). Each production centre then computes an overhead absorption rate (OAR) = budgeted overhead ÷ budgeted activity (machine hours for machine-intensive centres, labour hours for labour-intensive ones, or per unit), and a job’s cost card adds absorbed overhead = OAR × hours used. Because the OAR is predetermined, actual absorbed overhead (actual hours × OAR) differs from actual overhead: over-absorption (credit to profit) or under-absorption (charge). Activity-based costing (ABC) replaces the single volume-based rate with cost pools for activities (set-ups, inspections, material handling, machining) and cost drivers (number of set-ups, inspections…): each product is charged in proportion to the activities it consumes. Traditional volume-based rates over-cost high-volume simple products and under-cost low-volume complex ones; ABC corrects this, at the price of more data. Marginal costing charges only variable costs to products and treats fixed costs as period costs. Contribution = sales − variable costs; contribution per unit c = p − v; contribution/sales (C/S or P/V) ratio = c/p. Cost–volume–profit (CVP) analysis: break-even units = fixed costs ÷ contribution per unit; break-even revenue = fixed costs ÷ C/S ratio; units for a target profit = (fixed costs + target) ÷ c; margin of safety = budgeted (or actual) sales − break-even sales (also as a % of budgeted sales). The break-even chart shows total cost and revenue lines; the profit–volume chart plots profit against volume. When production differs from sales, absorption profit and marginal profit differ by the fixed overhead carried in the change in inventory (Δinventory × fixed OAR).',
      why: 'Pricing jobs and tenders, choosing which products to push or drop, deciding whether to accept a special order, setting sales targets and assessing risk all depend on knowing costs and contribution. Exams test cost cards, overhead analysis sheets, ABC comparisons and break-even calculations.',
      problem: 'Assign indirect costs to products and jobs fairly, and predict how profit changes with volume.',
      where: 'Job shops quoting prices, manufacturers costing products, service firms (hospitals, banks) using ABC, start-ups planning break-even, budget setting and make-or-buy decisions.',
      happens: 'Classify costs → allocate and apportion overheads → reapportion service centres → compute OARs → cost jobs; or identify activities and drivers for ABC → compare with traditional costs. For decisions: contribution per unit → break-even, margin of safety, target profit → reconcile marginal and absorption profit.',
      model: '<b>Splitting a shared house bill:</b> the rent is split by room size (apportionment), the internet by how much each person uses it (activity-based). Once everyone’s share is fixed, each extra pizza night costs only the pizza (marginal cost) — and you know how many lodgers you need before the house pays for itself (break-even).',
      outcomes: ['Classify costs by element, behaviour and traceability.', 'Allocate, apportion and reapportion overheads and compute absorption rates.', 'Prepare a job cost card and compute under/over absorption.', 'Compare activity-based and traditional costing.', 'Compute contribution, break-even, margin of safety and target-profit volume.', 'Reconcile marginal and absorption costing profits.']
    },
    B: {
      title: 'A factory with four departments',
      story: 'A factory’s Rs. 300 000 of monthly overheads — rent, machine depreciation, supervision and power — are shared between Machining, Assembly, Stores and Maintenance by floor area, machine value, staff numbers and kWh. Stores and Maintenance do not make products, so their totals are passed on: Stores half-and-half, Maintenance 80 % to Machining. Machining ends with Rs. 181 250 over 7 250 budgeted machine hours — Rs. 25 per machine hour — and Assembly Rs. 118 750 over 9 500 labour hours — Rs. 12.50 per labour hour. A job with Rs. 4 000 of materials, Rs. 3 000 of labour, 20 machine hours and 40 labour hours therefore costs Rs. 8 000. Machining actually ran 7 500 hours with Rs. 185 000 of overhead, so it over-absorbed Rs. 2 500. Activity-based costing tells a different story about two products: a single machine-hour rate puts Rs. 24 of overhead on each high-volume X and Rs. 30 on each low-volume Y, but Y causes 80 % of the set-ups; by activities, X carries Rs. 13.60 and Y Rs. 82. Finally, a product selling at Rs. 50 with variable cost Rs. 30 contributes Rs. 20 a unit: with fixed costs of Rs. 80 000 it breaks even at 4 000 units (Rs. 200 000 of sales), earns Rs. 40 000 at the budgeted 6 000 units — a margin of safety of 33 % — and needs 7 000 units for a Rs. 60 000 profit.',
      life: [['🏠', 'Splitting rent by room size', 'Apportionment.'], ['🧾', 'Quoting a job price', 'Job cost card.'], ['⚙️', 'Complex products eat set-up time', 'Activity-based costing.'], ['🎯', 'Sales needed to cover costs', 'Break-even.'], ['🛟', 'How far sales can fall', 'Margin of safety.']],
      tech: [['Allocation / apportionment', 'Assign overheads', ''], ['OAR', 'Budgeted OH ÷ budgeted activity', ''], ['Cost driver', 'ABC basis', ''], ['Contribution', 'p − v', ''], ['Break-even', 'F ÷ c', '']],
      map: [['Room size', 'Apportionment basis', ''], ['Internet usage', 'Cost driver', ''], ['Pizza cost', 'Variable cost', ''], ['Lodgers needed', 'Break-even volume', '']],
      reality: 'ERP systems (SAP CO, Oracle) run overhead allocation cycles and activity-based costing; finance teams use CVP models for budgeting and pricing.'
    },
    C: {
      intro: 'Two views of cost: full (absorption) for pricing and stock valuation, marginal for decisions.',
      math: `<div class="formula">OAR = budgeted overhead ÷ budgeted activity &nbsp;&nbsp; absorbed = actual activity × OAR &nbsp;&nbsp; ABC rate = pool cost ÷ driver volume</div>
        <div class="formula" style="font-size:1rem">c = p − v, C/S = c/p &nbsp;&nbsp; BEP = F/c units = F/(C/S) revenue &nbsp;&nbsp; target = (F + π)/c &nbsp;&nbsp; MOS = budget − BEP &nbsp;&nbsp; π_abs − π_marg = ΔInv × fixed OAR</div>`,
      diagram: {
        w: 1100, h: 200, title: 'From overheads to product costs and decisions', desc: 'Overheads are allocated and apportioned to cost centres, service centres are reapportioned to production centres, absorption rates charge products; ABC uses activity pools and drivers instead. Marginal costing separates contribution from fixed costs for break-even and decisions.',
        nodes: [['oh', 10, 70, 140, 60, 'Overheads', 'indirect costs', 'slate'], ['ap', 190, 70, 170, 60, 'Allocate / apportion', 'fair bases', 'blue'], ['re', 400, 10, 170, 56, 'Reapportion', 'service → production', 'blue'], ['oar', 400, 140, 170, 56, 'OAR', 'per MH / LH', 'amber'], ['abc', 620, 10, 190, 56, 'ABC', 'pools & drivers', 'purple'], ['pc', 620, 140, 190, 56, 'Product / job cost', 'cost card', 'green'], ['cvp', 860, 70, 220, 60, 'Marginal costing / CVP', 'contribution, break-even', 'red']],
        edges: [['oh', 'ap', ''], ['ap', 're', ''], ['re', 'oar', ''], ['oar', 'pc', ''], ['oh', 'abc', 'alternative'], ['abc', 'pc', ''], ['pc', 'cvp', 'decisions']]
      },
      legend: [['blue', 'Overhead analysis'], ['amber', 'Absorption'], ['purple', 'ABC'], ['green', 'Cost'], ['red', 'CVP']]
    },
    D: {
      intro: 'Build an overhead analysis sheet, pass service-department costs to production departments, compute absorption rates and a job cost card, compare ABC with a single plant-wide rate, and use a break-even chart and a marginal vs absorption profit reconciliation.',
      whatif: 'Move the sales-volume slider: profit moves along the contribution line, crossing zero at 4 000 units; the margin of safety updates.',
      reality: 'Every allocation, rate, job cost, ABC charge and CVP figure is computed from the stated data; totals are checked to agree.'
    },
    E: [
      ['Cost classification', 'Direct vs indirect, fixed vs variable.', 'Basis of every costing method.', 'Behaviour and traceability', 'Cost data', 'Prime cost, overheads', 'Spread overheads.'],
      ['Allocation and apportionment', 'Overheads to cost centres by fair bases.', 'Fair departmental totals.', 'Area, value, staff, kWh', 'Overheads, bases', 'Overhead analysis sheet', 'Service centres.'],
      ['Reapportionment and OAR', 'Service → production; OAR per hour.', 'Charge overhead to products.', 'Predetermined rates', 'Department totals, budgets', 'OARs, job cost', 'Check against actual.'],
      ['Activity-based costing', 'Activity pools and cost drivers.', 'Accurate costs for diverse products.', 'Cause-and-effect', 'Activities, drivers', 'ABC product costs', 'Decisions.'],
      ['Marginal costing and CVP', 'Contribution, break-even, MOS, target.', 'Volume decisions.', 'Contribution per unit', 'p, v, F', 'Break-even, MOS', 'Profit measures.'],
      ['Marginal vs absorption profit', 'Δinventory × fixed OAR.', 'Why profits differ.', 'Fixed overhead in inventory', 'Production, sales', 'Reconciliation', 'Done.']
    ],
    F: [
      { term: 'Cost classification', alias: ['direct cost', 'indirect cost', 'overhead', 'prime cost', 'fixed cost', 'variable cost', 'semi-variable', 'cost centre'], def: 'Grouping costs by element, behaviour, traceability and function.', purpose: 'Choose the right costing treatment.', how: 'Direct costs → cost units; overheads → cost centres.', example: 'Machining: production cost centre; Stores: service cost centre.', related: 'Cost centre', deep: '<p>Production cost centres make products; service cost centres support them.</p>' },
      { term: 'Allocation and apportionment', alias: ['allocation', 'apportionment', 'reapportionment', 'overhead analysis', 'service department', 'direct method', 'step down'], def: 'Assign whole overheads (allocation) or shares on fair bases (apportionment); pass service-centre costs to production centres (reapportionment).', purpose: 'Departmental overhead totals.', how: 'Rent by area, depreciation by value, supervision by staff, power by kWh.', example: 'Rent 120 000 by 4:3:2:1.', related: 'OAR', deep: '<p>The reciprocal method handles services provided between service centres.</p>' },
      { term: 'Overhead absorption rate', alias: ['overhead absorption rate', 'oar', 'absorption rate', 'machine hour rate', 'labour hour rate', 'absorption costing'], def: 'Budgeted overhead ÷ budgeted activity.', purpose: 'Charge overheads to jobs and products.', how: 'Machine hours for machine-intensive centres, labour hours for labour-intensive ones.', example: 'Rs. 25 per MH, Rs. 12.50 per LH.', related: 'Under/over absorption', deep: '<p>Predetermined rates allow costing before the period ends.</p>' },
      { term: 'Under- and over-absorption', alias: ['under absorption', 'over absorption', 'under-absorbed', 'over-absorbed'], def: 'Difference between overhead absorbed (actual activity × OAR) and overhead incurred.', purpose: 'Correct profit at period end.', how: 'Over: credit to P/L; under: charge.', example: '187 500 − 185 000 = 2 500 over.', related: 'Budget variance', deep: '<p>Caused by differences in activity and/or overhead spending from budget.</p>' },
      { term: 'Activity-based costing', alias: ['activity based costing', 'abc', 'cost driver', 'cost pool', 'activity'], def: 'Assign overheads through activity cost pools using cost drivers.', purpose: 'Accurate product costs when products differ in complexity.', how: 'Pool cost ÷ driver volume × driver usage.', example: 'Y: Rs. 82 per unit vs Rs. 30 traditional.', related: 'Traditional costing', deep: '<p>Traditional volume-based rates cross-subsidise complex, low-volume products.</p>' },
      { term: 'Contribution and C/S ratio', alias: ['contribution', 'contribution margin', 'c/s ratio', 'p/v ratio', 'marginal costing'], def: 'Contribution = sales − variable costs; C/S = contribution/sales.', purpose: 'CVP decisions.', how: 'c = p − v.', example: 'Rs. 20 per unit; 40 %.', related: 'Break-even', deep: '<p>In marginal costing fixed costs are period costs, not product costs.</p>' },
      { term: 'Break-even and margin of safety', alias: ['break even point', 'break-even point', 'margin of safety', 'target profit', 'cvp', 'cost volume profit'], def: 'BEP = F/c; MOS = budgeted sales − BEP.', purpose: 'Risk and targets.', how: 'Target units = (F + π)/c.', example: '4 000 units; MOS 2 000 (33 %).', related: 'Break-even chart', deep: '<p>CVP assumes linear costs and revenues, constant sales mix and no inventory change.</p>' }
    ],
    G: function () {
      const V = VCS.cvp, o = V.overheads(), j = V.job(), a = V.absorption(), b = V.abc(), c = V.cvp(), m = V.marginalVsAbsorption();
      return {
        intro: 'Overheads: rent 120 000 (area), machine depreciation 90 000 (value), supervision 60 000 (staff), power 30 000 (kWh). Stores reapportioned 50:50, Maintenance 80:20. Budget: 7 250 machine hours (Machining), 9 500 labour hours (Assembly).',
        steps: [
          ['Overhead analysis sheet', `<div class="calc">${o.rows.map(rw => `${rw.n.padEnd(21)} ${rw.split.map(v => r(v).padStart(8)).join('')}`).join('\n')}\n${'primary totals'.padEnd(21)} ${o.primary.map(v => r(v).padStart(8)).join('')}  (M, A, S, Mt)</div>`],
          ['Reapportionment and OARs', `<div class="calc">Stores ${r(o.primary[2])} → M ${r(o.reapp.Stores[0])}, A ${r(o.reapp.Stores[1])}\nMaintenance ${r(o.primary[3])} → M ${r(o.reapp.Maintenance[0])}, A ${r(o.reapp.Maintenance[1])}\nMachining ${r(o.final[0])} ÷ 7 250 MH = Rs. ${f2(o.oarM)}/MH;  Assembly ${r(o.final[1])} ÷ 9 500 LH = Rs. ${f2(o.oarA)}/LH</div>`],
          ['Job cost and absorption', `<div class="calc">materials ${r(j.mat)} + labour ${r(j.lab)} + Machining 20 × ${f2(o.oarM)} = ${r(j.ohM)} + Assembly 40 × ${f2(o.oarA)} = ${r(j.ohA)} → ${r(j.total)}\nabsorbed 7 500 × 25 = ${r(a.absorbed)} vs actual ${r(a.actualOH)} → ${a.over ? 'over' : 'under'}-absorbed ${r(Math.abs(a.diff))}</div>`],
          ['ABC vs traditional', `<div class="calc">single rate ${r(b.total)} ÷ 10 000 MH = Rs. ${f2(b.rate)}/MH → X ${f2(b.perUnit.tradX)}/unit, Y ${f2(b.perUnit.tradY)}/unit\n${b.pools.map(p => `${p.n}: Rs. ${f2(p.rate)} per ${p.drv.replace(/s$/, '')} → X ${r(p.X)}, Y ${r(p.Y)}`).join('\n')}\nABC → X ${f2(b.perUnit.abcX)}/unit, Y ${f2(b.perUnit.abcY)}/unit</div>`],
          ['CVP and profit reconciliation', `<div class="calc">c = 50 − 30 = ${c.c}; C/S = ${(100 * c.cs).toFixed(0)} %\nBEP = 80 000 / 20 = ${r(c.beU)} units = Rs. ${r(c.beRev)}\nbudget 6 000 units: profit ${r(c.profit)}; MOS ${r(c.mos)} units (${(100 * c.mosPct).toFixed(1)} %)\ntarget profit 60 000: ${r(c.targetU)} units\nproduction 6 000, sales 5 000, fixed production OH 60 000 (OAR ${m.oar}):\nmarginal profit ${r(m.marginal)}, absorption profit ${r(m.absorption)}, difference ${r(m.diff)} = 1 000 × ${m.oar}</div>`]
        ],
        result: `<p>The job costs Rs. ${r(j.total)}; ABC shows product Y is far more expensive to support than a single rate suggests; the product line breaks even at ${r(c.beU)} units with a ${(100 * c.mosPct).toFixed(0)} % margin of safety.</p>`,
        interpret: 'Pricing Y on traditional costs would under-price it and over-price X — the classic distortion ABC is designed to fix.',
        tryit: ['Price 80, variable cost 50, fixed costs 90 000. Break-even units and revenue?', '<div class="calc">c = 30 → <span class="hl">3 000 units</span>; C/S 37.5 % → <span class="hl">Rs. 240 000</span></div>']
      };
    },
    H: {
      tables: [
        { title: 'Apportionment bases', head: ['Overhead', 'Typical basis'], rows: [['Rent, rates, building insurance', 'Floor area'], ['Machine depreciation, insurance', 'Machine value'], ['Supervision, canteen', 'Number of employees'], ['Power', 'kWh or machine hours'], ['Stores (service centre)', 'Requisitions / material value'], ['Maintenance (service centre)', 'Maintenance hours']] },
        { title: 'Absorption vs marginal vs ABC', head: ['', 'Absorption', 'Marginal', 'ABC'], rows: [['Fixed production overhead', 'In product cost', 'Period cost', 'Via activities'], ['Inventory valuation', 'Full production cost', 'Variable cost', 'Full (activity) cost'], ['Best for', 'Pricing, external reporting', 'Short-term decisions, CVP', 'Diverse products, pricing'], ['Weakness', 'Arbitrary bases', 'Ignores fixed costs in pricing', 'Costly data']] }
      ],
      choose: { options: ['Machine-hour OAR', 'Labour-hour OAR', 'Activity-based costing'], questions: [['Highly automated machining centre', [3, 0, 1], [1, 0, 0], 'Machine-driven costs.'], ['Hand-assembly department', [0, 3, 0], [0, 1, 0], 'Labour-driven costs.'], ['Many products, some needing frequent set-ups', [0, 0, 3], [0, 0, 1], 'Cost drivers differ.']] }
    },
    I: {
      adv: [['Full product costs', 'Pricing and inventory.'], ['ABC accuracy', 'Cause-and-effect.'], ['CVP simplicity', 'Clear break-even and targets.'], ['Decision focus', 'Contribution.']],
      dis: [['Apportionment is arbitrary', 'Choice of bases.'], ['ABC is costly', 'Data collection.'], ['CVP assumptions', 'Linearity, constant mix.']],
      lim: [['Predetermined rates go wrong', 'Under/over absorption.'], ['Fixed costs change in steps', 'Relevant range.'], ['Multi-product break-even', 'Needs a sales mix.']],
      apps: [['Job and tender pricing', ''], ['Product profitability', ''], ['Budget targets', ''], ['Special-order decisions', '']]
    },
    J: {
      defs: [['Overhead absorption rate', `${kw('Budgeted overhead ÷ budgeted activity')} (hours or units), used to charge overhead to products.`], ['Activity-based costing', `Charging overheads to products through ${kw('activity cost pools')} and ${kw('cost drivers')}.`], ['Margin of safety', `${kw('Budgeted sales − break-even sales')}, often as a percentage of budgeted sales.`]],
      two: [['Classify Stores and Sewing departments.', `<p>Stores: ${kw('service')} cost centre; Sewing: ${kw('production')} cost centre.</p>`], ['Why does ABC change product costs?', `<p>Overheads follow the ${kw('activities')} products actually consume, not just volume.</p>`], ['Why do marginal and absorption profits differ?', `<p>Absorption carries ${kw('fixed overhead in inventory')}; the difference = Δinventory × fixed OAR.</p>`]],
      five: [['Compute the total production cost: materials 8 000 kg × 40, labour 300 h × 800 and 450 h × 1 200, production overhead 780 000 × 75 %.', '<p>320 000 + 240 000 + 540 000 + 585 000 = 1 685 000.</p>'], ['Price 50, variable cost 30, fixed cost 80 000, budget 6 000 units: break-even, margin of safety and units for a profit of 60 000.', '<p>BEP 4 000 units (Rs. 200 000); MOS 2 000 units = 33.3 %; target 7 000 units.</p>']],
      ten: [['Prepare an overhead analysis sheet with reapportionment, compute absorption rates and a job cost, compare ABC with traditional costing for two products, and carry out a CVP analysis with a break-even chart.', '<p>Primary totals 141 000/92 000/44 500/22 500; final 181 250/118 750; OARs 25/MH and 12.50/LH; job 8 000; ABC X 13.60, Y 82 vs 24, 30; BEP 4 000; MOS 33 %.</p>']],
      numerical: [['Budgeted overhead 120 000, budgeted machine hours 8 000. OAR?', '<div class="calc"><span class="hl">Rs. 15 per MH</span></div>'], ['Fixed costs 50 000, C/S ratio 25 %. Break-even revenue?', '<div class="calc"><span class="hl">Rs. 200 000</span></div>']],
      marks: '<ul class="mb-0"><li>Overhead analysis: 4.</li><li>Rates and costing: 3.</li><li>CVP / interpretation: 3.</li></ul>',
      keywords: ['direct cost', 'overhead', 'allocation', 'apportionment', 'reapportionment', 'absorption rate', 'under/over absorption', 'activity-based costing', 'cost driver', 'contribution', 'break-even', 'margin of safety']
    },
    K: [
      { t: 'mcq', q: 'Rent of a factory is usually apportioned by…', o: ['Number of employees', 'Floor area', 'Machine hours', 'kWh'], a: 1, why: 'Space occupied.', no: ['Supervision.', null, 'Machine costs.', 'Power.'] },
      { t: 'num', q: 'Budgeted overhead 181 250, budgeted machine hours 7 250. OAR per machine hour?', a: 25, tol: 0, why: '181 250 ÷ 7 250.' },
      { t: 'tf', q: 'True or false: a stores department is a production cost centre.', a: false, why: 'Service cost centre.' },
      { t: 'fill', q: 'Break-even units = fixed costs ÷ contribution per ____.', a: ['unit'], why: 'F/c.' },
      { t: 'num', q: 'Price 50, variable cost 30, fixed costs 80 000. Break-even units?', a: 4000, tol: 0, why: '80 000/20.' },
      { t: 'scn', q: 'A low-volume, complex product causes most set-ups but few machine hours. Under a machine-hour rate it is…', o: ['Over-costed', 'Under-costed', 'Costed correctly', 'Not costed'], a: 1, why: 'Set-up costs are spread by machine hours.', no: ['That is the high-volume product.', null, 'Only with ABC.', 'No.'] },
      { t: 'order', q: 'Order the absorption-costing steps.', o: ['Allocate and apportion overheads to cost centres', 'Reapportion service centre costs to production centres', 'Compute overhead absorption rates', 'Charge overhead to jobs using actual hours × OAR'], why: 'Procedure.' },
      { t: 'match', q: 'Match.', o: [['Set-ups', 'Cost driver'], ['Floor area', 'Apportionment basis'], ['p − v', 'Contribution per unit'], ['Budget − BEP', 'Margin of safety']], why: 'Terms.' },
      { t: 'num', q: 'Absorbed 187 500, actual overhead 185 000. Over-absorption?', a: 2500, tol: 0, why: 'Absorbed > actual.' },
      { t: 'tf', q: 'True or false: if production exceeds sales, absorption profit exceeds marginal profit.', a: true, why: 'Fixed overhead carried into inventory.' },
      { t: 'mcq', q: 'Budget 6 000 units, break-even 4 000 units. Margin of safety %?', o: ['25 %', '33.3 %', '50 %', '66.7 %'], a: 1, why: '2 000/6 000.', no: ['No.', null, 'Relative to BEP.', 'No.'] }
    ],
    L: { scenario: 'Explain how overheads are charged to products and how break-even analysis helps managers.', model: '<p>“Direct costs go straight to products; <b>overheads</b> are first <b>allocated</b> or <b>apportioned</b> to cost centres on fair bases — rent by floor area, depreciation by machine value — and <b>service</b> centres such as stores are <b>reapportioned</b> to production centres. Each production centre’s total divided by its budgeted hours gives an <b>absorption rate</b>, which charges overhead to each job; differences from actual overhead are <b>under- or over-absorption</b>. <b>Activity-based costing</b> instead uses activity pools and <b>cost drivers</b>, so complex low-volume products carry the overhead they cause. For decisions, <b>marginal costing</b> uses <b>contribution</b> = price − variable cost: <b>break-even</b> = fixed costs ÷ contribution per unit, the <b>margin of safety</b> is how far sales can fall before losses, and (fixed costs + target profit) ÷ contribution gives the sales needed.”</p>', checklist: ['Allocation and apportionment', 'Reapportionment', 'OAR', 'Under/over absorption', 'ABC and drivers', 'Contribution', 'Break-even and MOS'] },
    M: {
      myths: [['Overhead absorption gives the true cost.', 'It depends on arbitrary bases and budgets.', ''], ['ABC always lowers costs.', 'It redistributes costs between products.', ''], ['Break-even is where fixed costs are zero.', 'Where contribution covers fixed costs.', ''], ['Marginal and absorption profits are always equal.', 'Only when inventory does not change.', ''], ['Over-absorption is a loss.', 'It is a credit (too much was charged).', '']],
      sheet: { def: 'Costing overheads and volume decisions.', flow: 'allocate → apportion → reapportion → OAR → job cost; ABC; contribution → BEP, MOS, target', points: ['OAR = budgeted OH ÷ budgeted activity.', 'Over/under = absorbed − actual.', 'ABC rate = pool ÷ driver volume.', 'BEP = F/c; revenue = F/(C/S).', 'π_abs − π_marg = ΔInv × fixed OAR.'], keywords: ['apportionment', 'OAR', 'ABC', 'contribution', 'break-even'], formula: 'BEP = F / (p − v)' }
    }
  });
})();
