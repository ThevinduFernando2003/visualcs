/* VisualCS content — economic foundations: scarcity and the basic economic problem, the production possibility frontier and opportunity cost, economic growth, comparative advantage and gains from trade, economic systems (market, command, mixed), and explicit/implicit costs with accounting vs economic profit (sections A–M). Simulation: js/viz/economic-foundations.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /* A bowed-out PPF between food (x) and machines (y): x²/a² + y²/b² = 1. */
  const PPF = { a: 100, b: 80, y: (x, g = 1) => 80 * g * Math.sqrt(Math.max(0, 1 - (x / (100 * g)) ** 2)) };
  /** Opportunity cost of one more unit of food at x: −dy/dx (rises along the curve). */
  const oppCost = (x, g = 1) => { const h = 1e-4; return -(PPF.y(x + h, g) - PPF.y(x - h, g)) / (2 * h); };
  /** Classify a point against the frontier. */
  const classify = (x, y, g = 1) => { const v = (x / (100 * g)) ** 2 + (y / (80 * g)) ** 2; return Math.abs(v - 1) < 0.01 ? 'efficient' : v < 1 ? 'inefficient' : 'unattainable'; };
  /* Comparative advantage: per day, A makes 6 shirts or 3 phones; B makes 4 shirts or 4 phones. */
  const CA = { A: { shirts: 6, phones: 3 }, B: { shirts: 4, phones: 4 } };
  function comparative() {
    const oc = p => ({ shirt: CA[p].phones / CA[p].shirts, phone: CA[p].shirts / CA[p].phones });
    const noTrade = { shirts: 6 / 2 + 4 / 2, phones: 3 / 2 + 4 / 2 }, specialise = { shirts: 6, phones: 4 };
    return { ocA: oc('A'), ocB: oc('B'), noTrade, specialise };
  }
  /* Past-paper case: a sweet shop’s costs and profits (Rs). */
  const SHOP = { revenue: 1000000, material: 450000, wages: 80000, utilities: 50000, loan: 100000, rate: 0.1, asset: 200000, depRate: 0.1, rent: 5000 * 12, fd: 400000 * 0.1, salary: 15000 * 12 };
  function profits(s = SHOP) {
    const explicitItems = [['Materials', s.material], ['Wages', s.wages], ['Utilities', s.utilities], ['Loan interest (10%)', s.loan * s.rate], ['Depreciation (10%)', s.asset * s.depRate]];
    const implicitItems = [['Forgone rent', s.rent], ['Forgone FD interest', s.fd], ['Forgone salary', s.salary]];
    const ex = explicitItems.reduce((a, b) => a + b[1], 0), im = implicitItems.reduce((a, b) => a + b[1], 0);
    return { explicitItems, implicitItems, explicit: ex, implicit: im, economicCost: ex + im, accounting: s.revenue - ex, economic: s.revenue - ex - im };
  }
  VCS.econ = { PPF, oppCost, classify, CA, comparative, SHOP, profits };

  const rs = v => 'Rs. ' + Math.round(v).toLocaleString('en');
  VCS.defineTopic('economic-foundations', {
    tagline: 'Resources are <b>scarce</b> and wants are not, so every choice has an <b>opportunity cost</b>. The <b>production possibility frontier</b> pictures the trade-off, <b>comparative advantage</b> shows why trade helps both sides, <b>economic systems</b> decide who chooses, and <b>economic profit</b> counts the costs that accountants leave out.',
    A: {
      what: 'Economics studies how societies allocate scarce resources — land, labour, capital and entrepreneurship — among competing wants. Every economy must answer the basic questions: what to produce, how to produce it and for whom. The production possibility frontier (PPF or PPC) shows the maximum combinations of two goods an economy can produce with its resources and technology: points on the curve are efficient, points inside are inefficient (unemployment, waste), points outside are unattainable. Moving along the curve shows opportunity cost — the value of the next best alternative forgone; because resources are not equally suited to every use, the PPF is usually bowed outward and opportunity cost rises (law of increasing opportunity cost); a straight-line PPF means constant opportunity cost. Economic growth (more resources, better technology) shifts the PPF outward. Specialisation and trade follow from comparative advantage: a producer has a comparative advantage in the good with the lower opportunity cost (absolute advantage is just producing more with the same resources); if each specialises according to comparative advantage and trades at a price between their opportunity costs, total output rises and both can gain. Economic systems answer the basic questions differently: in a market (capitalist) economy, prices set by supply and demand and private ownership coordinate decisions; in a command (planned) economy the state owns resources and sets production and prices; a mixed economy, like Sri Lanka’s, combines private enterprise with government ownership, regulation, taxation and public services. Firms’ costs include explicit costs (payments to others: materials, wages, interest, depreciation) and implicit costs (the opportunity cost of the owner’s own resources: forgone salary, interest on own capital, rent on own premises). Accounting profit = revenue − explicit costs; economic profit = revenue − explicit − implicit costs; zero economic profit (normal profit) means the owner earns exactly what the resources could earn elsewhere.',
      why: 'Opportunity cost, trade-offs and incentives are the core ideas of economics used in every engineering and business decision: whether to build a product, where to invest capital, what to outsource, and whether a venture is really profitable once the owner’s own time and money are counted.',
      problem: 'Choose how to use limited resources and judge whether an activity is worth doing compared with the alternatives.',
      where: 'Business start-up decisions, national planning and policy, trade agreements, project selection, career and investment choices.',
      happens: 'Identify resources and alternatives → draw the PPF → measure opportunity cost along it → compare producers’ opportunity costs to decide specialisation → choose an allocation mechanism (market, command, mixed) → evaluate ventures using economic, not just accounting, profit.',
      model: '<b>An engineer’s Saturday:</b> spend it coding a side project or working paid overtime. The overtime pay given up is the opportunity cost of the side project. If you are much faster at coding than your friend but only slightly faster at design, you should code and let them design — that is comparative advantage.',
      outcomes: ['Explain scarcity and the basic economic questions.', 'Interpret a PPF: efficiency, opportunity cost, growth.', 'Explain increasing opportunity cost.', 'Identify comparative advantage and gains from trade.', 'Compare market, command and mixed economies.', 'Compute explicit, implicit and economic costs and accounting vs economic profit.']
    },
    B: {
      title: 'A country, two workers and a sweet shop',
      story: 'A country can make 100 units of food, 80 machines, or combinations on a bowed-out frontier. Moving from 20 to 40 units of food costs about 5 machines; moving from 80 to 90 units costs about 13 — the last farmers were better engineers. A point at 40 food and 40 machines is wasteful; 90 and 60 is out of reach until new technology shifts the curve outward. Two workers: A can make 6 shirts or 3 phones a day, B 4 shirts or 4 phones. A gives up only half a phone per shirt, B a whole phone, so A should make shirts and B phones: together they get 6 shirts and 4 phones instead of 5 and 3.5 by splitting their days. Finally, a sweet shop earns Rs. 1 000 000 and pays Rs. 610 000 in explicit costs (materials, wages, utilities, interest and depreciation) — an accounting profit of Rs. 390 000. But the owner gave up Rs. 60 000 rent, Rs. 40 000 deposit interest and a Rs. 180 000 salary; counting these implicit costs, the economic profit is only Rs. 110 000 — still positive, so staying in business beats the next best option.',
      life: [['🍕', 'Pizza or a movie on a budget', 'Opportunity cost.'], ['🏭', 'Factories vs farms', 'PPF trade-off.'], ['🤝', 'Splitting group work by strengths', 'Comparative advantage.'], ['🏛️', 'State-run railway, private buses', 'Mixed economy.'], ['🧾', 'Profit after paying yourself', 'Economic profit.']],
      tech: [['PPF', 'Maximum output combinations', ''], ['Opportunity cost', 'Next best alternative', ''], ['Comparative advantage', 'Lower opportunity cost', ''], ['Explicit cost', 'Money paid out', ''], ['Implicit cost', 'Own resources’ forgone return', '']],
      map: [['Saturday hours', 'Scarce resource', ''], ['Overtime pay forgone', 'Opportunity cost', ''], ['Who codes, who designs', 'Specialisation', ''], ['Pay yourself first', 'Economic profit', '']],
      reality: 'Investment appraisal uses a cost of capital — an opportunity cost — to discount cash flows; trade economists measure revealed comparative advantage from export data.'
    },
    C: {
      intro: 'Scarcity → choice → opportunity cost; trade and systems organise the choices; profit measures whether they pay.',
      math: `<div class="formula">opportunity cost of x = −Δy/Δx along the PPF &nbsp;&nbsp; comparative advantage: lower opportunity cost</div>
        <div class="formula" style="font-size:1rem">accounting profit = TR − explicit costs &nbsp;&nbsp; economic profit = TR − explicit − implicit costs</div>`,
      diagram: {
        w: 1100, h: 200, title: 'From scarcity to decisions', desc: 'Scarce resources force choices along the production possibility frontier; opportunity cost measures each choice; comparative advantage guides specialisation and trade; economic systems allocate resources; economic profit evaluates ventures.',
        nodes: [['s', 10, 70, 150, 60, 'Scarcity', 'limited resources', 'slate'], ['p', 200, 70, 170, 60, 'PPF', 'efficient frontier', 'blue'], ['o', 410, 10, 170, 56, 'Opportunity cost', 'rising along PPF', 'amber'], ['c', 410, 140, 170, 56, 'Comparative advantage', 'specialise & trade', 'green'], ['e', 640, 70, 190, 60, 'Economic system', 'market · command · mixed', 'purple'], ['f', 880, 70, 200, 60, 'Economic profit', 'TR − explicit − implicit', 'red']],
        edges: [['s', 'p', ''], ['p', 'o', ''], ['p', 'c', ''], ['o', 'e', ''], ['c', 'e', ''], ['e', 'f', 'firms']]
      },
      legend: [['blue', 'Frontier'], ['amber', 'Cost of choice'], ['green', 'Trade'], ['purple', 'Systems'], ['red', 'Profit']]
    },
    D: {
      intro: 'Move along a bowed-out PPF and watch opportunity cost rise, classify points as efficient, inefficient or unattainable, shift the frontier with growth, find comparative advantage between two workers, compare economic systems, and break a sweet shop’s profit into explicit and implicit costs.',
      whatif: 'Move the point along the frontier: the slope — the opportunity cost of one more unit of food — grows steeper the more food is already produced.',
      reality: 'Opportunity costs are slopes of the actual frontier; the profit breakdown reproduces the past-paper case exactly.'
    },
    E: [
      ['Scarcity and the PPF', 'Maximum combinations of two goods.', 'Make trade-offs visible.', 'Efficient frontier', 'Resources, technology', 'Curve', 'Move along it.'],
      ['Opportunity cost', 'Slope of the PPF.', 'Cost of every choice.', 'Increasing opportunity cost', 'Point on PPF', 'Units forgone', 'Points off the curve.'],
      ['Efficiency and growth', 'Inside, on, outside; outward shift.', 'Waste vs limits vs growth.', 'Shift of the frontier', 'Point, new technology', 'Classification', 'Two producers.'],
      ['Comparative advantage', 'Lower opportunity cost specialises.', 'Gains from trade.', 'Specialisation', 'Two PPFs', 'Larger total output', 'Who decides?'],
      ['Economic systems', 'Market, command, mixed.', 'Answer what/how/for whom.', 'Prices vs planning', 'Institutions', 'Allocation mechanism', 'Firms’ profit.'],
      ['Economic vs accounting profit', 'Add implicit costs.', 'True worth of a venture.', 'Normal profit', 'Revenue, costs', 'Economic profit', 'Done.']
    ],
    F: [
      { term: 'Scarcity', alias: ['scarcity', 'basic economic problem', 'factors of production', 'resources'], def: 'Limited resources relative to unlimited wants.', purpose: 'Why choices are needed.', how: 'What, how and for whom to produce.', example: 'Land, labour, capital, entrepreneurship.', related: 'Opportunity cost', deep: '<p>Free goods (air) are not scarce; economic goods are.</p>' },
      { term: 'Production possibility frontier', alias: ['ppf', 'ppc', 'production possibility curve', 'production possibilities frontier'], def: 'Maximum output combinations of two goods with given resources and technology.', purpose: 'Show efficiency, trade-offs, growth.', how: 'On = efficient, inside = inefficient, outside = unattainable.', example: '100 food or 80 machines.', related: 'Economic growth', deep: '<p>Bowed out because resources are specialised; straight if they are equally good at both.</p>' },
      { term: 'Opportunity cost', alias: ['opportunity cost', 'trade-off', 'increasing opportunity cost'], def: 'Value of the next best alternative forgone.', purpose: 'True cost of a choice.', how: 'Slope of the PPF; implicit costs for firms.', example: '≈ 5 machines for food 20 → 40.', related: 'Implicit cost', deep: '<p>Sunk costs are not opportunity costs — they are gone whatever you choose.</p>' },
      { term: 'Comparative advantage', alias: ['comparative advantage', 'absolute advantage', 'specialisation', 'gains from trade'], def: 'Ability to produce a good at a lower opportunity cost than others.', purpose: 'Basis of specialisation and trade.', how: 'Compare opportunity costs, not output levels.', example: 'A: shirt costs ½ phone; B: 1 phone → A makes shirts.', related: 'Terms of trade', deep: '<p>Trade benefits both if the price lies between their opportunity costs.</p>' },
      { term: 'Economic systems', alias: ['market economy', 'command economy', 'mixed economy', 'planned economy', 'capitalism', 'socialism', 'economic system'], def: 'Ways of allocating resources: prices (market), state plans (command) or both (mixed).', purpose: 'Answer the basic economic questions.', how: 'Ownership and decision rights.', example: 'Sri Lanka: state and private sectors coexist.', related: 'Market failure', deep: '<p>Mixed economies use markets but correct failures with taxes, regulation and public goods.</p>' },
      { term: 'Explicit and implicit costs', alias: ['explicit cost', 'implicit cost', 'economic cost', 'accounting cost'], def: 'Explicit: actual payments; implicit: forgone returns on the owner’s resources.', purpose: 'Full cost of a venture.', how: 'Economic cost = explicit + implicit.', example: 'Rs. 610 000 + Rs. 280 000 = Rs. 890 000.', related: 'Opportunity cost', deep: '<p>Depreciation is explicit (an accounting charge); forgone salary is implicit.</p>' },
      { term: 'Economic vs accounting profit', alias: ['economic profit', 'accounting profit', 'normal profit', 'supernormal profit'], def: 'Accounting: TR − explicit; economic: TR − explicit − implicit.', purpose: 'Decide whether to stay in business.', how: 'Zero economic profit = normal profit.', example: 'Rs. 390 000 vs Rs. 110 000.', related: 'Market structures', deep: '<p>In perfect competition, long-run economic profit is driven to zero by entry.</p>' }
    ],
    G: function () {
      const E = VCS.econ, p = E.profits(), ca = E.comparative();
      return {
        intro: 'PPF food x ∈ [0, 100], machines y = 80√(1 − (x/100)²); workers A (6 shirts or 3 phones), B (4 or 4); sweet shop with revenue Rs. 1 000 000.',
        steps: [
          ['Increasing opportunity cost', `<div class="calc">food 20 → 40: machines ${E.PPF.y(20).toFixed(1)} → ${E.PPF.y(40).toFixed(1)}, cost ${(E.PPF.y(20) - E.PPF.y(40)).toFixed(1)}\nfood 80 → 90: machines ${E.PPF.y(80).toFixed(1)} → ${E.PPF.y(90).toFixed(1)}, cost ${(E.PPF.y(80) - E.PPF.y(90)).toFixed(1)}</div>`],
          ['Classifying points', `<div class="calc">(40, 40): ${E.classify(40, 40)}; (60, 64): ${E.classify(60, 64)}; (90, 60): ${E.classify(90, 60)}</div>`],
          ['Comparative advantage', `<div class="calc">A: 1 shirt costs ${ca.ocA.shirt} phone; B: 1 shirt costs ${ca.ocB.shirt} phone → A specialises in shirts, B in phones\nhalf-day each: ${ca.noTrade.shirts} shirts + ${ca.noTrade.phones} phones; specialised: ${ca.specialise.shirts} shirts + ${ca.specialise.phones} phones</div>`],
          ['Explicit and implicit costs', `<div class="calc">${p.explicitItems.map(([n, v]) => `${n}: ${rs(v)}`).join('\n')}\nexplicit total ${rs(p.explicit)}\n${p.implicitItems.map(([n, v]) => `${n}: ${rs(v)}`).join('\n')}\nimplicit total ${rs(p.implicit)}; economic cost ${rs(p.economicCost)}</div>`],
          ['Profits', `<div class="calc">accounting profit = 1 000 000 − 610 000 = ${rs(p.accounting)}\neconomic profit = 1 000 000 − 890 000 = ${rs(p.economic)}</div>`]
        ],
        result: `<p>The shop’s economic profit of ${rs(p.economic)} is positive, so running it beats renting the premises, banking the deposit and returning to the old job.</p>`,
        interpret: 'If economic profit were negative, the business would be losing money compared with the owner’s alternatives even while showing an accounting profit.',
        tryit: ['Revenue 500 000, explicit costs 300 000, forgone salary 250 000. Economic profit?', '<div class="calc">500 000 − 300 000 − 250 000 = <span class="hl">−50 000</span></div>']
      };
    },
    H: {
      tables: [
        { title: 'Economic systems compared', head: ['Feature', 'Market', 'Command', 'Mixed'], rows: [['Ownership', 'Private', 'State', 'Both'], ['Prices set by', 'Supply and demand', 'Planners', 'Mostly markets, some controls'], ['What to produce', 'Consumer demand', 'State plan', 'Demand + policy'], ['Strength', 'Efficiency, innovation', 'Equality, coordination', 'Balance'], ['Weakness', 'Inequality, market failure', 'Inefficiency, shortages', 'Bureaucracy, distortions']] },
        { title: 'Costs and profits', head: ['Concept', 'Includes'], rows: [['Explicit cost', 'Materials, wages, rent paid, interest paid, depreciation'], ['Implicit cost', 'Forgone salary, interest on own funds, rent on own premises'], ['Accounting profit', 'TR − explicit'], ['Economic profit', 'TR − explicit − implicit'], ['Normal profit', 'Economic profit = 0']] }
      ],
      choose: { options: ['Opportunity cost', 'Comparative advantage', 'Economic profit'], questions: [['Should a doctor who types faster than her secretary do her own typing?', [1, 3, 0], [0, 1, 0], 'Her opportunity cost is higher.'], ['Is leaving a job to run a shop worthwhile?', [1, 0, 3], [0, 0, 1], 'Count the forgone salary.'], ['What does building a dam cost society?', [3, 0, 0], [1, 0, 0], 'What else the resources could do.']] }
    },
    I: {
      adv: [['Simple, powerful models', 'PPF, opportunity cost.'], ['Explains trade', 'Comparative advantage.'], ['Better decisions', 'Economic profit counts everything.'], ['Policy insight', 'Systems and trade-offs.']],
      dis: [['Two-good simplification', 'Real economies have millions.'], ['Implicit costs are estimates', 'Hard to measure.'], ['Assumes fixed resources', 'Short-run view.']],
      lim: [['Ignores distribution', 'Who gains from trade?'], ['Static', 'Technology changes.'], ['Rationality assumptions', 'Behavioural effects.']],
      apps: [['Start-up evaluation', ''], ['Outsourcing decisions', ''], ['Trade policy', ''], ['Public project appraisal', '']]
    },
    J: {
      defs: [['Opportunity cost', `The value of the ${kw('next best alternative')} forgone when a choice is made.`], ['Production possibility frontier', `The ${kw('maximum combinations')} of two goods producible with given ${kw('resources and technology')}.`], ['Economic profit', `${kw('Total revenue − explicit − implicit costs')}.`]],
      two: [['Why is the PPF usually bowed outward?', `<p>Resources are ${kw('specialised')}, so opportunity cost ${kw('increases')}.</p>`], ['What does a point inside the PPF show?', `<p>${kw('Inefficiency')}: unemployed or misused resources.</p>`], ['Why is Sri Lanka a mixed economy?', `<p>Both ${kw('state and private')} enterprises operate, with government regulation alongside markets.</p>`]],
      five: [['Explain the PPF and use it to illustrate two economic concepts.', '<p>Definition; opportunity cost (movement along, increasing cost); efficiency/inefficiency/unattainable points; economic growth (outward shift).</p>'], ['A shop earns Rs. 1 000 000 with explicit costs Rs. 610 000; the owner forgoes Rs. 280 000. Compute the profits and interpret.', '<p>Accounting Rs. 390 000; economic Rs. 110 000 > 0 ⇒ better than the alternatives.</p>']],
      ten: [['Using a PPF, explain scarcity, opportunity cost, efficiency and growth; show how comparative advantage creates gains from trade; and compare market, command and mixed economies.', '<p>PPF analysis, numeric opportunity costs, specialisation example, system comparison table.</p>']],
      numerical: [['A makes 10 cakes or 5 pies; B 6 cakes or 6 pies. Who has the comparative advantage in pies?', '<div class="calc">A: pie costs 2 cakes, B: 1 cake → <span class="hl">B</span></div>'], ['Explicit 70 000, implicit 30 000, revenue 90 000. Economic profit?', '<div class="calc"><span class="hl">−10 000</span></div>']],
      marks: '<ul class="mb-0"><li>Definition / graph: 4.</li><li>Concepts applied: 4.</li><li>Example: 2.</li></ul>',
      keywords: ['scarcity', 'PPF', 'opportunity cost', 'efficiency', 'economic growth', 'comparative advantage', 'mixed economy', 'explicit cost', 'implicit cost', 'economic profit']
    },
    K: [
      { t: 'mcq', q: 'A point outside the PPF is…', o: ['Efficient', 'Inefficient', 'Unattainable with current resources', 'The equilibrium'], a: 2, why: 'Beyond the frontier.', no: ['On the curve.', 'Inside.', null, 'No.'] },
      { t: 'tf', q: 'True or false: absolute advantage determines who should specialise.', a: false, why: 'Comparative advantage does.' },
      { t: 'fill', q: 'Economic profit = total revenue − explicit costs − ____ costs.', a: ['implicit'], why: 'Opportunity costs of own resources.' },
      { t: 'num', q: 'Revenue 1 000 000, explicit 610 000, implicit 280 000. Economic profit?', a: 110000, tol: 0, why: '1 000 000 − 890 000.' },
      { t: 'num', q: 'A makes 6 shirts or 3 phones per day. Opportunity cost of one shirt in phones?', a: 0.5, tol: 0, why: '3/6.' },
      { t: 'scn', q: 'A new technology raises output of both goods. On the PPF this is…', o: ['A movement along the curve', 'An outward shift', 'An inward shift', 'A move inside the curve'], a: 1, why: 'Economic growth.', no: ['That is a reallocation.', null, 'Disaster.', 'Waste.'] },
      { t: 'order', q: 'Order the calculation of economic profit.', o: ['List explicit costs paid', 'List implicit (opportunity) costs of own resources', 'Add them to get economic cost', 'Subtract from total revenue'], why: 'Procedure.' },
      { t: 'match', q: 'Match.', o: [['Market economy', 'Prices coordinate'], ['Command economy', 'State plans'], ['Mixed economy', 'Both'], ['Point inside PPF', 'Inefficiency']], why: 'Definitions.' },
      { t: 'tf', q: 'True or false: depreciation is an explicit cost.', a: true, why: 'Recorded in the accounts.' },
      { t: 'mcq', q: 'Which is an implicit cost?', o: ['Wages paid to staff', 'Interest on a bank loan', 'Salary the owner gave up', 'Electricity bill'], a: 2, why: 'Forgone income.', no: ['Explicit.', 'Explicit.', null, 'Explicit.'] },
      { t: 'mcq', q: 'Why does opportunity cost usually rise along the PPF?', o: ['Prices rise', 'Resources are not equally suited to both goods', 'Technology falls', 'Demand rises'], a: 1, why: 'Specialised resources.', no: ['Not in the model.', null, 'No.', 'Not in the model.'] }
    ],
    L: { scenario: 'Explain opportunity cost and the production possibility frontier, and why economists use economic rather than accounting profit.', model: '<p>“Because resources are <b>scarce</b>, every choice has an <b>opportunity cost</b> — the next best alternative given up. The <b>PPF</b> shows the maximum output combinations; moving along it shows the opportunity cost, which usually <b>rises</b> because resources are specialised. Points inside are <b>inefficient</b>, points outside <b>unattainable</b> until <b>growth</b> shifts the curve out. Producers should specialise where their opportunity cost is lowest — <b>comparative advantage</b> — and trade. For a firm, <b>accounting profit</b> subtracts only <b>explicit</b> costs, but <b>economic profit</b> also subtracts <b>implicit</b> costs such as the owner’s forgone salary and interest, so it tells whether the business beats the alternatives.”</p>', checklist: ['Scarcity', 'Opportunity cost', 'PPF points', 'Increasing cost', 'Comparative advantage', 'Explicit vs implicit', 'Economic profit'] },
    M: {
      myths: [['Opportunity cost is the money spent.', 'It is the best alternative forgone.', ''], ['The more productive person should do everything.', 'Specialise by comparative advantage.', ''], ['Accounting profit shows if a business is worthwhile.', 'Economic profit does.', ''], ['Trade must hurt one side.', 'Both gain if prices lie between opportunity costs.', ''], ['A point inside the PPF is unattainable.', 'It is attainable but inefficient.', '']],
      sheet: { def: 'Scarcity, choice and their costs.', flow: 'scarcity → PPF → opportunity cost → comparative advantage → systems → economic profit', points: ['On PPF efficient; inside inefficient; outside unattainable.', 'Opportunity cost = −Δy/Δx.', 'Specialise where opportunity cost is lower.', 'Economic cost = explicit + implicit.', 'Economic profit = TR − economic cost.'], keywords: ['PPF', 'opportunity cost', 'comparative advantage', 'mixed economy', 'economic profit'], formula: 'π_econ = TR − explicit − implicit' }
    }
  });
})();
