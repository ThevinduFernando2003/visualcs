/* VisualCS content — demand and supply: demand and supply functions from data, market equilibrium, shifts vs movements, consumer and producer surplus, price floors and ceilings with deadweight loss, per-unit taxes and incidence, and price elasticity of demand and total revenue (sections A–M). Simulation: js/viz/demand-supply.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /* Past-paper agricultural market: inverse demand Pd = a − bQ, inverse supply Ps = c + dQ. */
  const TABLE = [[0, 400, -80], [20, 320, 0], [40, 240, 80], [60, 160, 160], [80, 80, 240], [100, 0, 320]];
  /** Fit linear inverse functions from the price–quantity table. */
  function fit(T = TABLE) { const [p0, qd0, qs0] = T[0], [p1, qd1, qs1] = T[1], b = -(p1 - p0) / (qd1 - qd0), d = (p1 - p0) / (qs1 - qs0); return { a: p0 + b * qd0, b, c: p0 - d * qs0, d }; }
  const M0 = fit();
  /** Equilibrium with an optional demand shift and per-unit tax on sellers. */
  function equilibrium(m = M0, shift = 0, tax = 0) { const Q = (m.a + shift - m.c - tax) / (m.b + m.d), Pc = m.a + shift - m.b * Q, Pp = Pc - tax; return { Q, P: Pc, Pc, Pp, CS: 0.5 * (m.a + shift - Pc) * Q, PS: 0.5 * (Pp - m.c) * Q, rev: tax * Q }; }
  /** A binding price control (floor above or ceiling below equilibrium): traded quantity = short side of the market. */
  function control(price, m = M0) {
    const e = equilibrium(m), Qd = (m.a - price) / m.b, Qs = (price - m.c) / m.d, Q = Math.min(Qd, Qs), Pd = m.a - m.b * Q, Ps = m.c + m.d * Q;
    const CS = price >= e.P ? 0.5 * (m.a - price) * Q : 0.5 * (m.a - Pd) * Q + (Pd - price) * Q, PS = price >= e.P ? (price - Ps) * Q + 0.5 * (Ps - m.c) * Q : 0.5 * (price - m.c) * Q, DWL = 0.5 * (e.Q - Q) * (Pd - Ps);
    return { price, Qd, Qs, Q, gap: Qs - Qd, CS, PS, DWL, e };
  }
  /** Price elasticity of demand at price P on Q = (a − P)/b, and total revenue. */
  const ped = (P, m = M0) => { const Q = (m.a - P) / m.b; return -(1 / m.b) * P / Q; }, tr = (P, m = M0) => P * (m.a - P) / m.b;
  const arc = (P1, P2, m = M0) => { const Q1 = (m.a - P1) / m.b, Q2 = (m.a - P2) / m.b; return ((Q2 - Q1) / ((Q1 + Q2) / 2)) / ((P2 - P1) / ((P1 + P2) / 2)); };
  VCS.market = { TABLE, fit, M0, equilibrium, control, ped, tr, arc };

  const r = v => (+v.toFixed(2)).toLocaleString('en');
  VCS.defineTopic('demand-supply', {
    tagline: 'Prices emerge where what buyers want meets what sellers offer. From a table of prices and quantities, build the <b>demand</b> and <b>supply</b> functions, find the <b>equilibrium</b>, measure who gains with <b>consumer and producer surplus</b>, see the <b>deadweight loss</b> of price controls and taxes, and use <b>elasticity</b> to predict what happens to revenue.',
    A: {
      what: 'Demand is the quantity buyers are willing and able to buy at each price, other things equal; the law of demand says quantity demanded falls as price rises (substitution and income effects). Supply is the quantity sellers offer at each price and usually rises with price. A linear demand Q_d = α − βP can be written in inverse form P_d = a − bQ, and supply as P_s = c + dQ; the slopes come from two rows of a price–quantity table (ΔP/ΔQ). A change in the good’s own price moves along a curve; a change in another determinant shifts the curve — for demand: income (normal vs inferior goods), prices of substitutes and complements, tastes, expectations, population; for supply: input costs, technology, number of sellers, taxes and subsidies, weather. Market equilibrium is where P_d = P_s: no shortage or surplus. Consumer surplus (CS) is the area between the demand curve and the price — the value buyers get beyond what they pay; producer surplus (PS) is the area between the price and the supply curve; total surplus is maximised at the competitive equilibrium. A binding price ceiling below equilibrium (rent control) creates a shortage; a binding price floor above it (minimum or target price for farmers) creates a surplus. In both cases only the short side of the market trades, and the lost trades are a deadweight loss (DWL) = ½ × (lost quantity) × (gap between demand and supply prices). A per-unit tax t drives a wedge: buyers pay P_c, sellers receive P_p = P_c − t, quantity falls, the government collects t·Q, and a DWL triangle appears; the burden (incidence) falls more on the less elastic side. Price elasticity of demand PED = (%ΔQ)/(%ΔP) = (dQ/dP)(P/Q) (arc elasticity uses midpoints); |PED| > 1 is elastic, < 1 inelastic, = 1 unit elastic. Along a linear demand curve elasticity changes: elastic at high prices, inelastic at low prices. Total revenue TR = P·Q rises with a price increase when demand is inelastic, falls when it is elastic, and is maximised where |PED| = 1. Income elasticity separates normal (> 0), luxury (> 1) and inferior (< 0) goods; cross elasticity separates substitutes (> 0) from complements (< 0).',
      why: 'Pricing, forecasting, tax policy, subsidies and regulation all rest on demand, supply and elasticity. Engineers and managers use them to set prices, estimate how a cost increase passes on to customers, and judge the effect of government interventions.',
      problem: 'Predict prices and quantities in a market and measure the gains and losses from changes and interventions.',
      where: 'Pricing products and tickets, agricultural support prices, fuel taxes and subsidies, rent controls, electricity tariffs, forecasting the effect of input-cost shocks.',
      happens: 'Fit demand and supply from data → solve P_d = P_s → compute CS and PS → introduce a shift, control or tax → find the new quantity and prices → compute the new surpluses and DWL → use PED to predict revenue changes.',
      model: '<b>An auction that settles itself:</b> buyers shout their maximum prices, sellers their minimum. Trades happen until the next buyer values the good less than the next seller’s cost — that crossing is equilibrium. A buyer who would have paid 90 but pays 60 keeps 30 of surplus; a seller with cost 30 who receives 60 keeps 30. A price rule that blocks some of these trades destroys their surplus — the deadweight loss.',
      outcomes: ['Derive linear demand and supply functions from data.', 'Find market equilibrium and explain shifts vs movements.', 'Compute consumer, producer and total surplus.', 'Analyse price floors and ceilings and their deadweight loss.', 'Analyse a per-unit tax: incidence, revenue, DWL.', 'Compute price elasticity and relate it to total revenue.']
    },
    B: {
      title: 'An agricultural market',
      story: 'A survey of a vegetable market records quantities demanded and supplied at prices from 0 to 100. Every 20-rupee rise cuts demand by 80 and raises supply by 80, giving P_d = 100 − 0.25Q and P_s = 20 + 0.25Q. They cross at Q = 160, P = 60: consumers enjoy a surplus of 3 200 and farmers 3 200. The government sets a support price of 80 to help farmers: farmers now want to sell 240 but buyers take only 80, leaving a surplus of 160 units; at most 80 units change hands and 1 600 of surplus is destroyed. A ceiling of 40 would cause the opposite: a shortage of 160. A tax of 20 per unit instead raises the buyers’ price to 70 and cuts the farmers’ price to 50 — equal slopes, so the burden is split equally — collects 2 400 and destroys 400. At P = 60 demand is elastic (|PED| = 1.5): a price cut would raise revenue, and revenue is highest at P = 50 where |PED| = 1.',
      life: [['🥕', 'Vegetable prices after a flood', 'Supply shift.'], ['🏠', 'Rent control and waiting lists', 'Price ceiling shortage.'], ['🌾', 'Guaranteed paddy price', 'Price floor surplus.'], ['⛽', 'Fuel tax at the pump', 'Tax incidence.'], ['🎟️', 'Discount tickets fill the stadium', 'Elastic demand.']],
      tech: [['P_d = a − bQ', 'Inverse demand', ''], ['P_s = c + dQ', 'Inverse supply', ''], ['CS, PS', 'Surplus triangles', ''], ['DWL', 'Lost gains from trade', ''], ['PED', '(dQ/dP)(P/Q)', '']],
      map: [['Highest bid', 'Demand curve', ''], ['Lowest ask', 'Supply curve', ''], ['Bargain kept', 'Consumer surplus', ''], ['Blocked trades', 'Deadweight loss', '']],
      reality: 'Analysts estimate elasticities with regression on price and sales data; governments use surplus and DWL estimates in cost–benefit analysis of taxes and subsidies.'
    },
    C: {
      intro: 'Equilibrium, then interventions measured by changes in surplus.',
      math: `<div class="formula">P_d = a − bQ, P_s = c + dQ → Q* = (a − c)/(b + d), P* = a − bQ* &nbsp;&nbsp; CS = ½(a − P*)Q*, PS = ½(P* − c)Q*</div>
        <div class="formula" style="font-size:1rem">tax t: Q = (a − c − t)/(b + d) &nbsp;&nbsp; DWL = ½ ΔQ × (P_d − P_s) &nbsp;&nbsp; PED = (dQ/dP)(P/Q); TR max at |PED| = 1</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Analysing a market intervention', desc: 'Fit demand and supply, find equilibrium and surpluses, apply a shift, price control or tax, find the new traded quantity and prices, then compare surpluses to get the deadweight loss and use elasticity to explain revenue effects.',
        nodes: [['d', 10, 70, 150, 60, 'Data', 'P, Qd, Qs', 'slate'], ['f', 200, 70, 170, 60, 'Fit D and S', 'slopes ΔP/ΔQ', 'blue'], ['e', 410, 70, 170, 60, 'Equilibrium', 'Pd = Ps', 'green'], ['i', 620, 10, 200, 56, 'Intervention', 'floor · ceiling · tax', 'amber'], ['w', 620, 140, 200, 56, 'Surplus & DWL', 'triangles', 'red'], ['el', 870, 70, 210, 60, 'Elasticity', 'incidence, revenue', 'purple']],
        edges: [['d', 'f', ''], ['f', 'e', ''], ['e', 'i', ''], ['i', 'w', ''], ['e', 'el', ''], ['w', 'el', '']]
      },
      legend: [['blue', 'Model'], ['green', 'Equilibrium'], ['amber', 'Policy'], ['red', 'Welfare'], ['purple', 'Elasticity']]
    },
    D: {
      intro: 'Fit the market from its table, find the equilibrium and its surpluses, shift demand with income, impose a support price and a ceiling, add a per-unit tax, and trace elasticity and total revenue along the demand curve.',
      whatif: 'Move the demand-shift slider: an outward shift raises both price and quantity; the surplus triangles grow.',
      reality: 'All prices, quantities and areas are computed from the fitted linear functions and match the past-paper market (equilibrium 160 at 60; DWL 1 600 at a support price of 80).'
    },
    E: [
      ['Demand and supply from data', 'Fit P_d = a − bQ, P_s = c + dQ.', 'Turn observations into a model.', 'Slopes from Δ', 'Price table', 'Two functions', 'Solve.'],
      ['Equilibrium and surplus', 'Pd = Ps; CS and PS triangles.', 'Who gains from trade.', 'Market clearing', 'Functions', 'Q*, P*, CS, PS', 'Change something.'],
      ['Shifts vs movements', 'Determinants shift curves.', 'Predict new prices.', 'Comparative statics', 'Income, costs…', 'New equilibrium', 'Policy.'],
      ['Price controls', 'Floors and ceilings.', 'Surplus, shortage, DWL.', 'Short side trades', 'Control price', 'Q traded, DWL', 'Taxes.'],
      ['Taxes and incidence', 'Wedge t between buyer and seller prices.', 'Who really pays.', 'Relative slopes / elasticities', 't', 'Pc, Pp, revenue, DWL', 'Elasticity.'],
      ['Elasticity and revenue', 'PED along demand; TR curve.', 'Pricing decisions.', 'TR max at unit elasticity', 'Demand', 'PED, TR', 'Done.']
    ],
    F: [
      { term: 'Demand and supply functions', alias: ['demand', 'supply', 'demand function', 'supply function', 'law of demand', 'inverse demand'], def: 'Quantity demanded or supplied as a function of price (or price as a function of quantity).', purpose: 'Model a market.', how: 'Slope = ΔP/ΔQ from two observations.', example: 'P_d = 100 − 0.25Q, P_s = 20 + 0.25Q.', related: 'Equilibrium', deep: '<p>Demand slopes down because of substitution and income effects.</p>' },
      { term: 'Market equilibrium', alias: ['equilibrium', 'market equilibrium', 'equilibrium price', 'market clearing'], def: 'Price and quantity where quantity demanded equals quantity supplied.', purpose: 'Predict market outcomes.', how: 'Solve P_d = P_s.', example: 'Q = 160, P = 60.', related: 'Shortage, surplus', deep: '<p>Above equilibrium there is excess supply, below it excess demand; prices adjust.</p>' },
      { term: 'Shift vs movement', alias: ['shift in demand', 'movement along', 'determinants of demand', 'normal good', 'inferior good', 'substitute', 'complement'], def: 'Own-price changes move along a curve; other determinants shift it.', purpose: 'Comparative statics.', how: 'Income, related prices, tastes; input costs, technology.', example: 'Higher incomes shift demand right.', related: 'Elasticity', deep: '<p>Supply shifts left after a flood; demand shifts right in festival season.</p>' },
      { term: 'Consumer and producer surplus', alias: ['consumer surplus', 'producer surplus', 'total surplus', 'welfare'], def: 'CS: value above price paid; PS: price above cost of supply.', purpose: 'Measure gains from trade.', how: 'Triangle areas for linear curves.', example: 'CS = PS = 3 200 at equilibrium.', related: 'Deadweight loss', deep: '<p>Competitive equilibrium maximises total surplus (first welfare theorem).</p>' },
      { term: 'Price floor and ceiling', alias: ['price floor', 'price ceiling', 'support price', 'target price', 'minimum price', 'maximum price', 'rent control', 'price control'], def: 'Legal minimum above or maximum below the equilibrium price.', purpose: 'Protect producers or consumers.', how: 'Quantity traded = short side.', example: 'Floor 80: surplus 160; ceiling 40: shortage 160.', related: 'Deadweight loss', deep: '<p>Floors often require the government to buy the surplus or set quotas.</p>' },
      { term: 'Deadweight loss and tax incidence', alias: ['deadweight loss', 'dwl', 'tax incidence', 'tax burden', 'per unit tax', 'excise tax'], def: 'DWL: surplus lost because mutually beneficial trades do not happen; incidence: who bears a tax.', purpose: 'Evaluate interventions.', how: 'DWL = ½ΔQ(P_d − P_s); less elastic side bears more.', example: 'Tax 20: buyers +10, sellers −10, DWL 400.', related: 'Elasticity', deep: '<p>DWL grows with the square of the tax.</p>' },
      { term: 'Price elasticity of demand', alias: ['price elasticity', 'ped', 'elastic', 'inelastic', 'unit elastic', 'arc elasticity', 'total revenue'], def: 'PED = %ΔQ / %ΔP = (dQ/dP)(P/Q).', purpose: 'Predict quantity and revenue responses.', how: '|PED| > 1 elastic: price cut raises TR.', example: 'At P = 60: −1.5; TR max at P = 50.', related: 'Income and cross elasticity', deep: '<p>Elasticity varies along a straight demand line even though its slope is constant.</p>' }
    ],
    G: function () {
      const M = VCS.market, m = M.M0, e = M.equilibrium(), fl = M.control(80), ce = M.control(40), tx = M.equilibrium(m, 0, 20);
      return {
        intro: 'Price–quantity table: P = 0, 20, …, 100 with Qd = 400, 320, …, 0 and Qs = −80, 0, …, 320.',
        steps: [
          ['Fit the functions', `<div class="calc">demand slope ΔP/ΔQ = 20/(−80) → P_d = ${m.a} − ${m.b}Q\nsupply slope 20/80 → P_s = ${m.c} + ${m.d}Q</div>`],
          ['Equilibrium and surplus', `<div class="calc">100 − 0.25Q = 20 + 0.25Q → Q* = ${r(e.Q)}, P* = ${r(e.P)}\nCS = ½(100 − 60)(160) = ${r(e.CS)};  PS = ½(60 − 20)(160) = ${r(e.PS)}</div>`],
          ['Support price 80', `<div class="calc">Qd = ${r(fl.Qd)}, Qs = ${r(fl.Qs)} → surplus ${r(fl.gap)}; traded ${r(fl.Q)}\nCS ${r(fl.CS)}, PS ${r(fl.PS)}, DWL = ½(160 − 80)(80 − 40) = ${r(fl.DWL)}</div>`],
          ['Ceiling 40 and a tax of 20', `<div class="calc">ceiling: shortage ${r(-ce.gap)}, DWL ${r(ce.DWL)}\ntax: Q = ${r(tx.Q)}, buyers pay ${r(tx.Pc)}, sellers get ${r(tx.Pp)}, revenue ${r(tx.rev)}, DWL ${r(0.5 * (e.Q - tx.Q) * 20)}</div>`],
          ['Elasticity and revenue', `<div class="calc">Q = 400 − 4P: PED at 60 = −4 × 60/160 = ${r(M.ped(60))} (elastic); at 40 = ${r(M.ped(40))} (inelastic)\nTR = P(400 − 4P) is largest at P = 50: TR = ${r(M.tr(50))}\narc PED between 40 and 60 = ${r(M.arc(40, 60))}</div>`]
        ],
        result: '<p>The free market trades 160 units at 60 with total surplus 6 400. Every intervention trades fewer units and destroys surplus (1 600 for the floor or ceiling, 400 for the tax).</p>',
        interpret: 'With elastic demand, a price cut raises revenue; with inelastic demand, a price rise does — so firms facing inelastic demand pass cost increases on more easily.',
        tryit: ['Q_d = 200 − 2P, Q_s = −40 + 4P. Equilibrium?', '<div class="calc">200 − 2P = −40 + 4P → P = <span class="hl">40</span>, Q = <span class="hl">120</span></div>']
      };
    },
    H: {
      tables: [
        { title: 'Price controls and taxes', head: ['Policy', 'Effect', 'Who gains', 'Who loses', 'DWL'], rows: [['Price floor (above P*)', 'Surplus', 'Producers who still sell', 'Consumers', 'Yes'], ['Price ceiling (below P*)', 'Shortage', 'Consumers who still buy', 'Producers', 'Yes'], ['Per-unit tax', 'Wedge, less traded', 'Government (revenue)', 'Both sides', 'Yes'], ['Subsidy', 'More traded', 'Both sides', 'Taxpayers', 'Yes']] },
        { title: 'Elasticity and total revenue', head: ['Demand', '|PED|', 'Price rise', 'Price cut'], rows: [['Elastic', '> 1', 'TR falls', 'TR rises'], ['Unit elastic', '= 1', 'TR unchanged', 'TR unchanged'], ['Inelastic', '< 1', 'TR rises', 'TR falls']] }
      ],
      choose: { options: ['Shift demand', 'Shift supply', 'Movement along'], questions: [['Consumers’ incomes rise (normal good)', [3, 0, 0], [1, 0, 0], 'Determinant of demand.'], ['A drought destroys crops', [0, 3, 0], [0, 1, 0], 'Supply falls.'], ['The good’s own price falls', [0, 0, 3], [0, 0, 1], 'Own price.']] }
    },
    I: {
      adv: [['Simple, predictive model', 'Two curves.'], ['Quantifies welfare', 'CS, PS, DWL.'], ['Guides pricing', 'Elasticity.'], ['Policy analysis', 'Taxes and controls.']],
      dis: [['Linear approximations', 'Real curves bend.'], ['Ceteris paribus', 'Many things change at once.'], ['Hard to measure demand', 'Needs data and estimation.']],
      lim: [['Competitive markets only', 'Monopoly differs.'], ['Ignores externalities', 'Social vs private costs.'], ['Static', 'Adjustment takes time.']],
      apps: [['Agricultural policy', ''], ['Tax design', ''], ['Pricing strategy', ''], ['Utility tariffs', '']]
    },
    J: {
      defs: [['Equilibrium', `The price at which ${kw('quantity demanded equals quantity supplied')}.`], ['Deadweight loss', `The ${kw('total surplus lost')} when trades that would benefit both sides do not happen.`], ['Price elasticity of demand', `${kw('% change in quantity / % change in price')}.`]],
      two: [['Effect of a binding price floor?', `<p>A ${kw('surplus')}: Qs > Qd; only Qd is traded.</p>`], ['Relationship between PED and TR?', `<p>Elastic: price ${kw('cut raises TR')}; inelastic: price ${kw('rise raises TR')}.</p>`], ['Who bears most of a tax?', `<p>The ${kw('less elastic')} side of the market.</p>`]],
      five: [['From the table, construct P_d and P_s and find the equilibrium.', '<p>Slopes 20/(−80) and 20/80: P_d = 100 − 0.25Q, P_s = 20 + 0.25Q; Q = 160, P = 60.</p>'], ['The government sets a target price of 80. Find quantities, surpluses and DWL.', '<p>Qd = 80, Qs = 240 (surplus 160); traded 80; CS = 800, PS = 4 000, DWL = 1 600.</p>']],
      ten: [['For the agricultural market, find equilibrium and surpluses; analyse a support price of 80, a ceiling of 40 and a tax of 20 with graphs; and explain how elasticity affects total revenue and tax incidence.', '<p>160 at 60, CS = PS = 3 200; floor: surplus 160, DWL 1 600; ceiling: shortage 160, DWL 1 600; tax: Q 120, Pc 70, Pp 50, revenue 2 400, DWL 400, equal incidence; PED −1.5 at 60, TR max at 50.</p>']],
      numerical: [['Price rises 10 %, quantity falls 25 %. PED?', '<div class="calc"><span class="hl">−2.5</span> (elastic)</div>'], ['Equilibrium Q 100, P 50, demand intercept 90. CS?', '<div class="calc">½ × 40 × 100 = <span class="hl">2 000</span></div>']],
      marks: '<ul class="mb-0"><li>Functions / equilibrium: 4.</li><li>Policy and surplus: 4.</li><li>Graph / elasticity: 2.</li></ul>',
      keywords: ['demand', 'supply', 'equilibrium', 'shift', 'consumer surplus', 'producer surplus', 'price floor', 'price ceiling', 'deadweight loss', 'tax incidence', 'elasticity', 'total revenue']
    },
    K: [
      { t: 'num', q: 'P_d = 100 − 0.25Q and P_s = 20 + 0.25Q. Equilibrium quantity?', a: 160, tol: 0, why: '80 = 0.5Q.' },
      { t: 'mcq', q: 'A binding price ceiling causes…', o: ['A surplus', 'A shortage', 'No change', 'Higher prices'], a: 1, why: 'Qd > Qs.', no: ['That is a floor.', null, 'Only if not binding.', 'Price is capped.'] },
      { t: 'tf', q: 'True or false: if demand is inelastic, raising the price raises total revenue.', a: true, why: 'Quantity falls proportionally less.' },
      { t: 'fill', q: 'The surplus lost because of a tax or price control is the ____ loss.', a: ['deadweight', 'dead weight'], why: 'DWL.' },
      { t: 'num', q: 'Equilibrium Q = 160 at P = 60 with demand intercept 100. Consumer surplus?', a: 3200, tol: 0, why: '½ × 40 × 160.' },
      { t: 'scn', q: 'Petrol demand is very inelastic, supply fairly elastic. Who bears most of a fuel tax?', o: ['Producers', 'Consumers', 'Equally shared', 'Nobody'], a: 1, why: 'Less elastic side bears more.', no: ['They are elastic.', null, 'Only with equal elasticities.', 'No.'] },
      { t: 'order', q: 'Order the analysis of a price floor.', o: ['Find the free-market equilibrium', 'Check the floor is above it (binding)', 'Compute Qd and Qs at the floor; traded = Qd', 'Compute new surpluses and the DWL'], why: 'Procedure.' },
      { t: 'match', q: 'Match.', o: [['Income rises (normal good)', 'Demand shifts right'], ['Input costs rise', 'Supply shifts left'], ['Own price falls', 'Movement along demand'], ['Substitute’s price rises', 'Demand shifts right']], why: 'Shifts vs movements.' },
      { t: 'num', q: 'Q = 400 − 4P. Price that maximises total revenue?', a: 50, tol: 0, why: 'TR′ = 400 − 8P = 0.' },
      { t: 'tf', q: 'True or false: a straight-line demand curve has the same elasticity everywhere.', a: false, why: 'P/Q changes along it.' },
      { t: 'mcq', q: 'A tax of 20 per unit with equal demand and supply slopes raises the buyers’ price by…', o: ['0', '10', '20', '40'], a: 1, why: 'Half the tax.', no: ['No.', null, 'Only with perfectly inelastic demand.', 'No.'] }
    ],
    L: { scenario: 'Explain how a government support price for a crop affects the market, using demand and supply.', model: '<p>“From the price–quantity data I fit <b>demand</b> P = 100 − 0.25Q and <b>supply</b> P = 20 + 0.25Q; they cross at the <b>equilibrium</b> Q = 160, P = 60, where <b>consumer and producer surplus</b> are each 3 200. A <b>support price</b> of 80 is a binding <b>price floor</b>: farmers offer 240 but buyers take only 80, a <b>surplus</b> of 160. Only 80 units trade, so the trades between 80 and 160 that would have benefited both sides are lost — a <b>deadweight loss</b> of ½ × 80 × 40 = 1 600. Producers who still sell gain, consumers lose. Because demand is <b>elastic</b> around this price, revenue from buyers also falls; the government may have to buy the surplus.”</p>', checklist: ['Fitted functions', 'Equilibrium', 'Surpluses', 'Floor is binding', 'Surplus quantity', 'Deadweight loss', 'Who gains / loses'] },
    M: {
      myths: [['A price floor helps everyone in the industry.', 'Only producers who still sell; consumers lose and surplus is wasted.', ''], ['Higher prices always raise revenue.', 'Not if demand is elastic.', ''], ['A shift and a movement are the same.', 'Only own-price changes move along the curve.', ''], ['The party that pays the tax bears it.', 'Incidence depends on elasticities.', ''], ['Price controls have no cost if nobody complains.', 'Deadweight loss is still real.', '']],
      sheet: { def: 'Markets, equilibrium and welfare.', flow: 'fit D, S → equilibrium → surplus → intervention → new Q, prices → DWL; elasticity → revenue', points: ['Q* from P_d = P_s.', 'CS = ½(a − P*)Q*; PS = ½(P* − c)Q*.', 'Floors → surplus; ceilings → shortage.', 'DWL = ½ΔQ(P_d − P_s).', 'TR max where |PED| = 1.'], keywords: ['equilibrium', 'surplus', 'DWL', 'incidence', 'elasticity'], formula: 'PED = (dQ/dP)(P/Q)' }
    }
  });
})();
