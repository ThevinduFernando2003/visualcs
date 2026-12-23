/* VisualCS content — financial accounting: the accounting equation and double entry, the trial balance, year-end adjustments (closing inventory, depreciation, accruals, prepayments, bad debts), the statement of profit or loss, the statement of financial position, depreciation methods and the disposal account (sections A–M). Simulation: js/viz/financial-statements.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /* Transactions for a new business and their effect on Assets = Liabilities + Equity (Rs.). */
  const TXNS = [
    ['Owner invests cash', { cash: 500000 }, {}, { capital: 500000 }],
    ['Buys equipment for cash', { cash: -200000, equipment: 200000 }, {}, {}],
    ['Buys inventory on credit', { inventory: 120000 }, { payables: 120000 }, {}],
    ['Sells goods costing 80 000 for 150 000 on credit', { inventory: -80000, receivables: 150000 }, {}, { profit: 70000 }],
    ['Takes a bank loan', { cash: 300000 }, { loan: 300000 }, {}],
    ['Pays salaries', { cash: -40000 }, {}, { profit: -40000 }],
    ['Customer pays 100 000', { cash: 100000, receivables: -100000 }, {}, {}],
    ['Owner withdraws cash', { cash: -20000 }, {}, { drawings: -20000 }]
  ];
  function equation() { const st = { A: {}, L: {}, E: {} }, rows = []; TXNS.forEach(([d, a, l, e]) => { [[st.A, a], [st.L, l], [st.E, e]].forEach(([s, c]) => Object.entries(c).forEach(([k, v]) => { s[k] = (s[k] || 0) + v; })); const sum = o => Object.values(o).reduce((x, y) => x + y, 0); rows.push({ d, A: sum(st.A), L: sum(st.L), E: sum(st.E), snap: JSON.parse(JSON.stringify(st)) }); }); return rows; }
  /* Trial balance of Harbour Traders, year ended 31 March (Rs. ’000). */
  const TB = [['Capital', 0, 8400], ['Sales', 0, 60000], ['Purchases', 35000, 0], ['Opening inventory', 4000, 0], ['Land', 6000, 0], ['Buildings (cost)', 10000, 0], ['Buildings – acc. depreciation', 0, 1000], ['Motor vehicle (cost)', 3000, 0], ['Motor vehicle – acc. depreciation', 0, 600], ['Trade receivables', 5000, 0], ['Trade payables', 0, 3000], ['Cash and bank', 1800, 0], ['Bank loan (10 %)', 0, 5000], ['Salaries', 8000, 0], ['Rent', 2400, 0], ['Electricity', 900, 0], ['Advertising', 600, 0], ['Loan interest', 300, 0], ['Drawings', 1000, 0]];
  const ADJ = { closingInv: 5000, bldDepRate: 0.05, mvDepRate: 0.2, accruedElec: 100, prepaidRent: 400, badDebts: 200, loanRate: 0.1 };
  const tb = n => TB.find(r => r[0] === n);
  function statements(a = ADJ) {
    const g = n => tb(n)[1] || tb(n)[2], dr = TB.reduce((s, r) => s + r[1], 0), cr = TB.reduce((s, r) => s + r[2], 0);
    const cogs = g('Opening inventory') + g('Purchases') - a.closingInv, gp = g('Sales') - cogs;
    const depB = a.bldDepRate * g('Buildings (cost)'), depM = a.mvDepRate * (g('Motor vehicle (cost)') - g('Motor vehicle – acc. depreciation')), interest = a.loanRate * g('Bank loan (10 %)');
    const exp = [['Salaries', g('Salaries')], ['Rent (2 400 − 400 prepaid)', g('Rent') - a.prepaidRent], ['Electricity (900 + 100 accrued)', g('Electricity') + a.accruedElec], ['Advertising', g('Advertising')], ['Bad debts', a.badDebts], ['Depreciation – buildings (5 % of cost)', depB], ['Depreciation – motor vehicle (20 % reducing)', depM], ['Loan interest (10 % of 5 000)', interest]];
    const totalExp = exp.reduce((s, e) => s + e[1], 0), np = gp - totalExp;
    const nca = [['Land', g('Land'), 0], ['Buildings', g('Buildings (cost)'), g('Buildings – acc. depreciation') + depB], ['Motor vehicle', g('Motor vehicle (cost)'), g('Motor vehicle – acc. depreciation') + depM]];
    const ncaTotal = nca.reduce((s, n) => s + n[1] - n[2], 0), ca = [['Inventory', a.closingInv], ['Trade receivables (5 000 − 200)', g('Trade receivables') - a.badDebts], ['Prepaid rent', a.prepaidRent], ['Cash and bank', g('Cash and bank')]], caTotal = ca.reduce((s, c) => s + c[1], 0);
    const equity = g('Capital') + np - g('Drawings'), ncl = g('Bank loan (10 %)'), cl = [['Trade payables', g('Trade payables')], ['Accrued electricity', a.accruedElec], ['Accrued loan interest', interest - g('Loan interest')]], clTotal = cl.reduce((s, c) => s + c[1], 0);
    return { dr, cr, cogs, gp, exp, totalExp, np, nca, ncaTotal, ca, caTotal, assets: ncaTotal + caTotal, equity, ncl, cl, clTotal, liabEq: equity + ncl + clTotal };
  }
  /** Straight-line vs reducing-balance carrying amounts. */
  const straight = (cost, life, resid, y) => Math.max(resid, cost - (cost - resid) / life * y), reducing = (cost, rate, y) => cost * Math.pow(1 - rate, y);
  /** Disposal account (past paper): cost 2 500 000, accumulated depreciation 1 250 000, proceeds 1 800 000. */
  const disposal = (cost = 2500000, accDep = 1250000, proceeds = 1800000) => ({ cost, accDep, proceeds, nbv: cost - accDep, gain: proceeds - (cost - accDep) });
  VCS.fs = { TXNS, equation, TB, ADJ, statements, straight, reducing, disposal };

  const k = v => (+v.toFixed(0)).toLocaleString('en');
  VCS.defineTopic('financial-statements', {
    tagline: 'Every transaction keeps <b>Assets = Liabilities + Equity</b> in balance. Record each one twice (debit and credit), list the balances in a <b>trial balance</b>, make the year-end <b>adjustments</b>, and produce the two key reports: the <b>statement of profit or loss</b> and the <b>statement of financial position</b>.',
    A: {
      what: 'Financial accounting records and reports an entity’s transactions for external users (owners, lenders, tax authorities). An asset is a present economic resource controlled by the entity as a result of past events; a liability is a present obligation to transfer economic resources; equity is the residual interest (assets − liabilities). The accounting equation A = L + E holds after every transaction because of double entry: each transaction is recorded with equal debits and credits. Debits increase assets and expenses (and drawings) and decrease liabilities, equity and income; credits do the opposite. Account balances are listed in a trial balance, whose total debits equal total credits (it detects some errors but not all — omissions, compensating errors or wrong accounts can still balance). At the year end, adjustments apply the accruals (matching) principle: closing inventory reduces cost of sales (COGS = opening inventory + purchases − closing inventory); depreciation allocates the cost of non-current assets over their useful lives (straight-line: (cost − residual)/life each year; reducing balance: a fixed rate on the carrying amount); accrued expenses (used but unpaid) add to expenses and create current liabilities; prepayments (paid in advance) reduce expenses and create current assets; bad debts written off reduce receivables and are expensed (allowances for doubtful debts work similarly). The statement of profit or loss (income statement) reports revenue − cost of sales = gross profit, less operating expenses (distribution, administrative) and finance costs = profit for the year; other comprehensive income items (e.g. revaluation gains) complete the statement of comprehensive income. The statement of financial position (balance sheet) lists non-current assets at carrying amount (cost − accumulated depreciation), current assets (inventory, receivables, prepayments, cash), equity (capital + profit − drawings, or share capital + retained earnings), non-current liabilities (long-term loans) and current liabilities (payables, accruals, overdraft); it must balance. When a non-current asset is sold, a disposal account compares the proceeds with the carrying amount: gain = proceeds − (cost − accumulated depreciation). A statement of changes in equity reconciles opening and closing equity, and the statement of cash flows explains the change in cash (next topic).',
      why: 'Financial statements are how businesses are judged by investors, banks and tax authorities, and how managers see whether their decisions made money. Engineers running projects or start-ups must read them, and exams ask for them to be prepared from a trial balance with adjustments.',
      problem: 'Record transactions consistently and summarise them into reports that show profit and financial position.',
      where: 'Company annual reports, bank loan applications, tax returns, start-up investor updates, project and department budgets.',
      happens: 'Transactions → double entry in ledger accounts → trial balance → year-end adjustments (inventory, depreciation, accruals, prepayments, bad debts) → statement of profit or loss → statement of financial position (equity updated with profit and drawings) → check it balances.',
      model: '<b>A seesaw that must stay level:</b> one side is what the business has (assets), the other who paid for it (liabilities and owners’ equity). Every transaction moves weight so that the seesaw stays level — buying a machine with cash just moves weight within one side; borrowing adds equal weight to both sides; earning profit adds to assets and to equity.',
      outcomes: ['Apply the accounting equation to transactions.', 'Apply double-entry rules and prepare a trial balance.', 'Make year-end adjustments for inventory, depreciation, accruals, prepayments and bad debts.', 'Prepare a statement of profit or loss.', 'Prepare a statement of financial position that balances.', 'Compute depreciation by two methods and a gain or loss on disposal.']
    },
    B: {
      title: 'A year at Harbour Traders',
      story: 'An owner starts a trading business with Rs. 500 000. Buying equipment just swaps cash for equipment; buying inventory on credit adds an asset and a payable; selling goods costing 80 000 for 150 000 adds 70 000 of profit to equity; after a loan, salaries, a customer receipt and drawings, assets still equal liabilities plus equity at every step. A year later another business, Harbour Traders, has a trial balance with debits and credits of Rs. 78 000 000 each (figures in thousands: 78 000). Closing inventory of 5 000 makes cost of sales 34 000 and gross profit 26 000. Rent of 2 400 includes 400 paid in advance; electricity of 100 is still owed; 200 of debts are bad; buildings depreciate 5 % of cost and the vehicle 20 % on its carrying amount; a full year’s loan interest of 500 is due but only 300 was paid. After expenses of 13 280 the profit is 12 720. The statement of financial position shows non-current assets of 16 420 and current assets of 12 000 — total 28 420 — matched exactly by equity 20 120, the loan 5 000 and current liabilities 3 300.',
      life: [['⚖️', 'A level seesaw', 'Accounting equation.'], ['📒', 'Two entries for every transaction', 'Double entry.'], ['💡', 'An electricity bill not yet received', 'Accrual.'], ['🏠', 'Rent paid in advance', 'Prepayment.'], ['🚚', 'A van losing value each year', 'Depreciation.']],
      tech: [['A = L + E', 'Accounting equation', ''], ['Dr = Cr', 'Trial balance', ''], ['COGS', 'Opening + purchases − closing', ''], ['Carrying amount', 'Cost − accumulated depreciation', ''], ['Gain on disposal', 'Proceeds − carrying amount', '']],
      map: [['What the business has', 'Assets', ''], ['Who paid for it', 'Liabilities + equity', ''], ['Seesaw stays level', 'Double entry', ''], ['Matching costs to the year', 'Accruals principle', '']],
      reality: 'Accounting software posts double entries automatically and produces statements under IFRS (in Sri Lanka, SLFRS); auditors check that they present a true and fair view.'
    },
    C: {
      intro: 'From transactions to two statements that tie together through equity.',
      math: `<div class="formula">A = L + E &nbsp;&nbsp; Σ debits = Σ credits &nbsp;&nbsp; COGS = opening inv. + purchases − closing inv. &nbsp;&nbsp; GP = sales − COGS</div>
        <div class="formula" style="font-size:1rem">closing equity = capital + profit − drawings &nbsp;&nbsp; SL depreciation = (cost − residual)/life &nbsp;&nbsp; RB = rate × carrying amount &nbsp;&nbsp; gain = proceeds − (cost − acc. dep.)</div>`,
      diagram: {
        w: 1100, h: 200, title: 'The accounting cycle', desc: 'Transactions are journalised with double entry and posted to ledger accounts; balances form the trial balance; year-end adjustments are applied; the statement of profit or loss gives profit, which flows into equity on the statement of financial position.',
        nodes: [['t', 10, 70, 150, 60, 'Transactions', 'source documents', 'slate'], ['d', 200, 70, 170, 60, 'Double entry', 'Dr = Cr', 'blue'], ['tb', 410, 70, 160, 60, 'Trial balance', 'balances', 'blue'], ['a', 610, 70, 170, 60, 'Adjustments', 'inv · dep · accruals', 'amber'], ['p', 820, 10, 260, 56, 'Statement of profit or loss', 'profit for the year', 'green'], ['b', 820, 140, 260, 56, 'Statement of financial position', 'A = L + E', 'purple']],
        edges: [['t', 'd', ''], ['d', 'tb', ''], ['tb', 'a', ''], ['a', 'p', ''], ['a', 'b', ''], ['p', 'b', 'profit → equity']]
      },
      legend: [['blue', 'Recording'], ['amber', 'Adjusting'], ['green', 'Performance'], ['purple', 'Position']]
    },
    D: {
      intro: 'Step through transactions and watch both sides of the accounting equation, check a trial balance, apply each year-end adjustment, build the statement of profit or loss, balance the statement of financial position, and compare depreciation methods and a disposal.',
      whatif: 'Change the closing inventory: cost of sales, profit, equity and current assets all move together — and the statement still balances.',
      reality: 'Statements are computed from the trial balance and adjustments; the totals are checked to balance; the disposal is the past-paper example.'
    },
    E: [
      ['Accounting equation', 'A = L + E after every transaction.', 'Foundation of double entry.', 'Dual effect', 'Transactions', 'Balanced equation', 'Record in accounts.'],
      ['Trial balance', 'List debit and credit balances.', 'Check arithmetic of the ledger.', 'Σ Dr = Σ Cr', 'Ledger', 'Balanced list', 'Adjust.'],
      ['Year-end adjustments', 'Inventory, depreciation, accruals, prepayments, bad debts.', 'Match income and expenses to the period.', 'Accruals principle', 'Trial balance + notes', 'Adjusted figures', 'Statements.'],
      ['Statement of profit or loss', 'Sales − COGS − expenses.', 'Performance for the period.', 'Gross and net profit', 'Adjusted income and expenses', 'Profit', 'Position.'],
      ['Statement of financial position', 'Assets = equity + liabilities.', 'Position at the year end.', 'Classification current / non-current', 'Adjusted balances + profit', 'Balanced statement', 'Asset detail.'],
      ['Depreciation and disposal', 'SL vs RB; disposal account.', 'Allocate cost; gain or loss on sale.', 'Carrying amount', 'Cost, rate, proceeds', 'Charges, gain', 'Done.']
    ],
    F: [
      { term: 'Accounting equation', alias: ['accounting equation', 'assets', 'liabilities', 'equity', 'asset definition'], def: 'Assets = Liabilities + Equity.', purpose: 'Keeps records consistent.', how: 'Every transaction affects at least two items.', example: 'Credit purchase: inventory ↑, payables ↑.', related: 'Double entry', deep: '<p>An asset is a present economic resource controlled by the entity as a result of past events.</p>' },
      { term: 'Double entry and trial balance', alias: ['double entry', 'debit', 'credit', 'trial balance', 'ledger'], def: 'Each transaction is recorded as equal debits and credits; the trial balance lists all balances.', purpose: 'Completeness and arithmetic check.', how: 'Dr: assets, expenses, drawings; Cr: liabilities, equity, income.', example: 'Σ Dr = Σ Cr = 78 000.', related: 'Errors', deep: '<p>Errors of omission, commission, principle and compensating errors do not upset the balance.</p>' },
      { term: 'Accruals and prepayments', alias: ['accrual', 'accrued expense', 'prepayment', 'prepaid', 'accruals principle', 'matching principle'], def: 'Accrued: expense incurred but unpaid; prepaid: paid in advance for a later period.', purpose: 'Match expenses to the period.', how: 'Accrual: + expense, + current liability; prepayment: − expense, + current asset.', example: 'Electricity +100; rent −400.', related: 'Cash basis', deep: '<p>Accrued income and income received in advance work the same way for revenue.</p>' },
      { term: 'Cost of sales and inventory', alias: ['cost of sales', 'cogs', 'closing inventory', 'opening inventory', 'gross profit'], def: 'COGS = opening inventory + purchases − closing inventory.', purpose: 'Gross profit.', how: 'Closing inventory is an asset on the SOFP.', example: '4 000 + 35 000 − 5 000 = 34 000.', related: 'Inventory valuation', deep: '<p>Inventory is valued at the lower of cost and net realisable value.</p>' },
      { term: 'Depreciation', alias: ['depreciation', 'straight line', 'reducing balance', 'carrying amount', 'accumulated depreciation', 'net book value'], def: 'Systematic allocation of an asset’s cost over its useful life.', purpose: 'Match asset cost to the periods that use it.', how: 'SL: (cost − residual)/life; RB: rate × carrying amount.', example: 'Vehicle: 20 % × 2 400 = 480.', related: 'Disposal', deep: '<p>Depreciation is a non-cash expense — it is added back in the indirect cash-flow method.</p>' },
      { term: 'Statement of profit or loss', alias: ['income statement', 'profit and loss', 'statement of profit or loss', 'statement of comprehensive income', 'net profit'], def: 'Revenue and expenses for a period, ending in profit for the year.', purpose: 'Measure performance.', how: 'Sales − COGS = GP; − expenses = profit.', example: 'Profit 12 720.', related: 'OCI', deep: '<p>Other comprehensive income (e.g. revaluation surplus) is shown below profit.</p>' },
      { term: 'Statement of financial position', alias: ['balance sheet', 'statement of financial position', 'sofp', 'current assets', 'non-current assets', 'current liabilities'], def: 'Assets, liabilities and equity at a date.', purpose: 'Show financial position.', how: 'Classify current / non-current; equity = capital + profit − drawings.', example: 'Total 28 420 = 28 420.', related: 'Accounting equation', deep: '<p>Disposal: gain = proceeds − carrying amount; e.g. 1 800 000 − 1 250 000 = 550 000.</p>' }
    ],
    G: function () {
      const S = VCS.fs, st = S.statements(), eq = S.equation(), d = S.disposal();
      return {
        intro: 'Harbour Traders trial balance (Rs. ’000) with adjustments: closing inventory 5 000; buildings 5 % on cost; vehicle 20 % reducing balance; electricity accrued 100; rent prepaid 400; bad debts 200; loan interest 10 % (300 paid).',
        steps: [
          ['Accounting equation (new business)', `<div class="calc">${eq.map(r => `${r.d}: A ${k(r.A)} = L ${k(r.L)} + E ${k(r.E)}`).join('\n')}</div>`],
          ['Trial balance and cost of sales', `<div class="calc">Σ debits ${k(st.dr)} = Σ credits ${k(st.cr)}\nCOGS = 4 000 + 35 000 − 5 000 = ${k(st.cogs)}; gross profit = 60 000 − ${k(st.cogs)} = ${k(st.gp)}</div>`],
          ['Expenses after adjustments', `<div class="calc">${st.exp.map(([n, v]) => `${n}: ${k(v)}`).join('\n')}\ntotal ${k(st.totalExp)} → profit for the year ${k(st.np)}</div>`],
          ['Statement of financial position', `<div class="calc">non-current: ${st.nca.map(([n, c, a]) => `${n} ${k(c - a)}`).join(', ')} = ${k(st.ncaTotal)}\ncurrent: ${st.ca.map(([n, v]) => `${n.split(' (')[0]} ${k(v)}`).join(', ')} = ${k(st.caTotal)}\nequity 8 400 + ${k(st.np)} − 1 000 = ${k(st.equity)}; loan ${k(st.ncl)}; current liabilities ${k(st.clTotal)}\n${k(st.assets)} = ${k(st.liabEq)}</div>`],
          ['Disposal (past-paper)', `<div class="calc">cost ${k(d.cost)}, accumulated depreciation ${k(d.accDep)} → carrying amount ${k(d.nbv)}\nproceeds ${k(d.proceeds)} → gain on disposal ${k(d.gain)}</div>`]
        ],
        result: `<p>Profit for the year is Rs. ${k(st.np)} 000 and the statement of financial position balances at Rs. ${k(st.assets)} 000.</p>`,
        interpret: 'Profit (12 720) is not cash: depreciation, accruals and credit sales mean cash moved differently — the cash flow statement explains how.',
        tryit: ['Wages paid 9 000; 500 still owing at year end. Expense in profit or loss?', '<div class="calc">9 000 + 500 = <span class="hl">9 500</span>; accrual 500 is a current liability</div>']
      };
    },
    H: {
      tables: [
        { title: 'Debit and credit rules', head: ['Account type', 'Increase', 'Decrease', 'Normal balance'], rows: [['Asset', 'Dr', 'Cr', 'Dr'], ['Expense', 'Dr', 'Cr', 'Dr'], ['Drawings', 'Dr', 'Cr', 'Dr'], ['Liability', 'Cr', 'Dr', 'Cr'], ['Equity (capital)', 'Cr', 'Dr', 'Cr'], ['Income', 'Cr', 'Dr', 'Cr']] },
        { title: 'Year-end adjustments', head: ['Adjustment', 'Profit or loss', 'Statement of financial position'], rows: [['Closing inventory', 'Reduces cost of sales', 'Current asset'], ['Depreciation', 'Expense', 'Reduces carrying amount'], ['Accrued expense', 'Increases expense', 'Current liability'], ['Prepaid expense', 'Reduces expense', 'Current asset'], ['Bad debt written off', 'Expense', 'Reduces receivables']] }
      ],
      choose: { options: ['Accrual', 'Prepayment', 'Depreciation'], questions: [['December electricity bill arrives in January', [3, 0, 0], [1, 0, 0], 'Owed at year end.'], ['Insurance paid for the next 6 months', [0, 3, 0], [0, 1, 0], 'Paid in advance.'], ['Delivery van used for its third year', [0, 0, 3], [0, 0, 1], 'Allocate cost.']] }
    },
    I: {
      adv: [['Self-checking', 'Double entry and balancing.'], ['Comparable reports', 'Standard formats.'], ['Accruals give true profit', 'Matching principle.'], ['Basis for analysis', 'Ratios and cash flows.']],
      dis: [['Historical cost', 'Not current values.'], ['Judgement in estimates', 'Useful lives, bad debts.'], ['Profit ≠ cash', 'Needs a cash flow statement.']],
      lim: [['Non-financial value ignored', 'Brand, skills.'], ['Trial balance misses some errors', 'Omissions, compensating errors.'], ['Annual snapshot', 'Position changes daily.']],
      apps: [['Annual reports', ''], ['Loan applications', ''], ['Tax returns', ''], ['Start-up reporting', '']]
    },
    J: {
      defs: [['Asset', `A ${kw('present economic resource')} controlled by the entity as a result of ${kw('past events')}.`], ['Accrued expense', `An expense ${kw('incurred but not yet paid')}, shown as a ${kw('current liability')}.`], ['Depreciation', `The systematic ${kw('allocation of cost')} of a non-current asset over its ${kw('useful life')}.`]],
      two: [['Why does the accounting equation always balance?', `<p>${kw('Double entry')}: each transaction has equal debit and credit effects.</p>`], ['Name an error the trial balance does not reveal.', `<p>${kw('Omission')}, commission, principle or compensating errors.</p>`], ['How is closing inventory treated?', `<p>${kw('Deducted')} in cost of sales; shown as a ${kw('current asset')}.</p>`]],
      five: [['A vehicle costing 2 500 000 with accumulated depreciation 1 250 000 is sold for 1 800 000. Prepare the disposal account.', '<p>Dr cost 2 500 000, profit on disposal 550 000 = 3 050 000; Cr accumulated depreciation 1 250 000, cash 1 800 000 = 3 050 000.</p>'], ['Explain the treatment of accrued and prepaid expenses in the financial statements.', '<p>Accrued: add to the expense, show as a current liability. Prepaid: subtract from the expense, show as a current asset.</p>']],
      ten: [['From the Harbour Traders trial balance and adjustments, prepare the statement of profit or loss and the statement of financial position.', '<p>GP 26 000; expenses 13 280; profit 12 720; NCA 16 420; CA 12 000; equity 20 120; loan 5 000; CL 3 300; total 28 420.</p>']],
      numerical: [['Cost 10 000, residual 1 000, life 5 years. Straight-line charge?', '<div class="calc">9 000/5 = <span class="hl">1 800</span></div>'], ['25 % reducing balance on 8 000 for 2 years. Carrying amount?', '<div class="calc">8 000 × 0.75² = <span class="hl">4 500</span></div>']],
      marks: '<ul class="mb-0"><li>Format: 2.</li><li>Adjustments: 5.</li><li>Totals balancing: 3.</li></ul>',
      keywords: ['accounting equation', 'double entry', 'trial balance', 'accrual', 'prepayment', 'depreciation', 'cost of sales', 'gross profit', 'statement of profit or loss', 'statement of financial position']
    },
    K: [
      { t: 'mcq', q: 'Buying inventory on credit…', o: ['Increases assets and equity', 'Increases assets and liabilities', 'Decreases assets', 'Has no effect'], a: 1, why: 'Inventory ↑, payables ↑.', no: ['No profit yet.', null, 'No.', 'It does.'] },
      { t: 'tf', q: 'True or false: a balanced trial balance proves the accounts are free of errors.', a: false, why: 'Some errors do not affect the balance.' },
      { t: 'fill', q: 'Cost of sales = opening inventory + purchases − ____ inventory.', a: ['closing'], why: 'Definition.' },
      { t: 'num', q: 'Vehicle cost 3 000, accumulated depreciation 600, 20 % reducing balance. This year’s depreciation?', a: 480, tol: 0, why: '0.2 × 2 400.' },
      { t: 'num', q: 'Cost 2 500 000, accumulated depreciation 1 250 000, sold for 1 800 000. Gain on disposal?', a: 550000, tol: 0, why: '1 800 000 − 1 250 000.' },
      { t: 'scn', q: 'Rent of 2 400 was paid, of which 400 covers next year. What appears in this year’s statements?', o: ['Expense 2 400', 'Expense 2 000 and prepayment 400', 'Expense 2 800', 'Liability 400'], a: 1, why: 'Prepayment.', no: ['Ignores the prepayment.', null, 'Wrong direction.', 'It is an asset.'] },
      { t: 'order', q: 'Order the accounting cycle.', o: ['Record transactions with double entry', 'Prepare the trial balance', 'Make year-end adjustments', 'Prepare the statements of profit or loss and financial position'], why: 'Cycle.' },
      { t: 'match', q: 'Match.', o: [['Accrued expense', 'Current liability'], ['Prepaid expense', 'Current asset'], ['Accumulated depreciation', 'Reduces non-current assets'], ['Drawings', 'Reduces equity']], why: 'Classification.' },
      { t: 'num', q: 'Capital 8 400, profit 12 720, drawings 1 000. Closing equity?', a: 20120, tol: 0, why: 'Capital + profit − drawings.' },
      { t: 'tf', q: 'True or false: depreciation is a cash outflow.', a: false, why: 'Non-cash expense.' },
      { t: 'mcq', q: 'Which has a normal credit balance?', o: ['Trade receivables', 'Purchases', 'Trade payables', 'Drawings'], a: 2, why: 'Liability.', no: ['Asset.', 'Expense.', null, 'Debit.'] }
    ],
    L: { scenario: 'Explain how a trial balance is turned into the final financial statements.', model: '<p>“Transactions are recorded with <b>double entry</b>, so the <b>accounting equation</b> A = L + E always holds and the <b>trial balance</b> has equal debits and credits. At the year end I make <b>adjustments</b> so income and expenses match the period: <b>closing inventory</b> reduces cost of sales, <b>depreciation</b> spreads asset costs, <b>accrued</b> expenses are added and shown as liabilities, <b>prepayments</b> are removed and shown as assets, and <b>bad debts</b> reduce receivables. The <b>statement of profit or loss</b> runs from sales through cost of sales to <b>gross profit</b>, less expenses to <b>profit for the year</b>. Profit is added to capital (less drawings) in the <b>statement of financial position</b>, which lists non-current and current assets against equity and liabilities — and must balance.”</p>', checklist: ['Double entry / equation', 'Trial balance', 'Inventory', 'Depreciation', 'Accruals and prepayments', 'Profit or loss format', 'SOFP balances'] },
    M: {
      myths: [['Profit equals cash in the bank.', 'Accruals, credit sales and depreciation separate them.', ''], ['Drawings are an expense.', 'They reduce equity, not profit.', ''], ['Depreciation is the fall in market value.', 'It allocates cost over useful life.', ''], ['A balanced trial balance means no errors.', 'Several error types still balance.', ''], ['Prepayments are liabilities.', 'They are current assets.', '']],
      sheet: { def: 'Recording and reporting transactions.', flow: 'transactions → double entry → trial balance → adjustments → P/L → SOFP', points: ['A = L + E; Σ Dr = Σ Cr.', 'COGS = opening + purchases − closing.', 'Accrual: + expense, + liability; prepayment: − expense, + asset.', 'SL = (cost − residual)/life; RB = rate × CA.', 'Gain on disposal = proceeds − CA.'], keywords: ['double entry', 'trial balance', 'accruals', 'depreciation', 'SOFP'], formula: 'A = L + E' }
    }
  });
})();
