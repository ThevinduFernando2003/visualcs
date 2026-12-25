/* VisualCS content — employment law and social security (Sri Lanka): the Shop and Office Employees Act (hours, meal intervals, weekly, public, Poya and annual holidays), the EPF Act (8 % + 12 %, interest ≥ 2.5 %, refund conditions, nominees), the ETF Act (3 %, five-year withdrawal rule), and the Payment of Gratuity Act (five years, half a month or 14 days per year, 30 days, surcharges) (sections A–M). Simulation: js/viz/employment-law-epf-etf.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('employment-law-epf-etf', {
    tagline: 'Labour law sets the floor every employer must meet: <b>hours and holidays</b> for shop and office staff, and three social-security schemes. Under <b>EPF</b> the employee pays 8 % and the employer 12 %; under <b>ETF</b> the employer pays 3 %; and after five years a leaver is owed a <b>gratuity</b> of half a month’s pay for each year served.',
    A: {
      what: '<p><b>Social security</b> means a secure income that replaces earnings when they are interrupted by retirement, incapacity or death. Sri Lanka’s labour code supports it through several acts. The <b>Shop and Office Employees Act No. 19 of 1954</b> covers shop and office staff:</p><ul><li><b>Hours:</b> normal hours of at most <b>8 a day and 45 a week</b>, not counting rest and meal intervals. Meal intervals are one hour between 11 am and 2 pm, half an hour between 4 and 6 pm, and one hour between 7 and 10 pm.</li><li><b>Weekly holidays:</b> <b>one whole holiday and one half-holiday</b> each week, paid if the employee worked at least <b>28 hours</b> that week.</li><li><b>Public holidays:</b> paid; anyone who works one gets either a substitute paid holiday by 31 December or <b>double pay</b>.</li><li><b>Full Moon Poya days:</b> a holiday, or at least <b>1.5 times</b> the daily rate for working.</li><li><b>Annual holidays:</b> 14 days a year after the first year (at least 7 of them consecutive), plus up to 7 days for private business or illness. In the first year the entitlement runs 14, 10, 7 or 4 days depending on the quarter employment started.</li><li><b>Minimum age and night work:</b> rules on the youngest age of employment and on night work by women and young persons.</li><li><b>Premises:</b> lighting, ventilation and sanitary facilities.</li><li><b>Late pay:</b> surcharges of 20–50 %.</li></ul><p>The <b>Employees’ Provident Fund Act No. 15 of 1958</b> creates a compulsory retirement fund for private-sector and semi-government employees who have no pension. An employer must register within 14 days of hiring its first employee. Each month the <b>employee pays 8 %</b> and the <b>employer pays 12 %</b> of total earnings (salary, cost-of-living and other allowances, food, commissions). Interest of <b>not less than 2.5 %</b> a year is credited on the 31 December balance. The full balance is refunded on retirement, permanent incapacity, migration, moving to pensionable employment, marriage (for women) and certain restructurings. A member can name nominees, who share the balance equally if the member dies.</p><p>The <b>Employees’ Trust Fund Act No. 46 of 1980</b> requires every employer, of any size, to pay <b>3 %</b> of total earnings, with interest of at least 3 %. Members may withdraw at most once every <b>five years</b>, unless they are over 60 or leaving the country for good. The balance is paid when employment ends. The <b>Payment of Gratuity Act No. 12 of 1983</b> requires employers with 15 or more workers to pay a gratuity to anyone with <b>at least five completed years</b> of service. It is <b>half a month’s last salary for each year</b> for monthly-rated workers and <b>14 days’ wage per year</b> for others, and must be paid <b>within 30 days</b> of the job ending or the worker’s death. Late payment attracts a surcharge of 10 % (up to one month late), 15 % (up to three months), 20 % (up to six), 25 % (up to twelve) and 30 % beyond that.</p>',
      why: 'These rules decide how much an employee takes home, what employment really costs the employer, and what a worker leaves with. Getting them wrong brings surcharges, fines and disputes.',
      problem: 'Calculate statutory contributions, entitlements and limits correctly.',
      where: 'Payroll, HR policy, offer letters, exit settlements, labour-tribunal claims.',
      happens: 'Monthly: deduct 8 % EPF; employer adds 12 % EPF + 3 % ETF. Weekly: check hours and holidays. On exit: refund rules, gratuity within 30 days.',
      model: '<b>A shared savings jar:</b> each month you drop in 8 coins from your pay, your employer adds 12 to your EPF jar and 3 to a second ETF jar, and the jars earn interest. When you leave after five or more years, your employer also hands you a thank-you envelope (gratuity) of half a month’s pay for every year.',
      outcomes: ['State the shop and office limits on hours and holidays.', 'Compute EPF and ETF contributions, take-home pay and employer cost.', 'Project an EPF balance with interest.', 'Compute a gratuity and late surcharges.', 'List EPF refund and ETF withdrawal rules.', 'Explain social security.']
    },
    B: {
      title: 'A payroll and an exit',
      story: 'An office assistant earns 150 000 a month. Each month payroll deducts EPF of 8 % (12 000), so the take-home before tax is 138 000. The employer adds 12 % EPF (18 000) and 3 % ETF (4 500), so employment costs it 172 500 a month, and 30 000 a month goes into the EPF account. If those contributions earn 2.5 % interest for 10 years, the account grows to about 4.13 million. Her rota of five 8-hour days and a 5-hour Saturday adds up to 45 hours, within both the 8-hours-a-day and 45-hours-a-week limits. A rota with a 9-hour day would break the daily limit even if the weekly total stayed at 45. When a colleague earning 180 000 retired after 12 completed years, his gratuity was 180 000 / 2 × 12 = 1 080 000, due within 30 days. Payment was two months late, so a 15 % surcharge was added. A cleaner paid 2 500 a day for 8 years received 14 × 2 500 × 8 = 280 000. A junior who left after 4 years received no gratuity, because the minimum is five years.',
      life: [['🫙', 'Savings jar', 'EPF.'], ['✉️', 'Thank-you envelope', 'Gratuity.'], ['⏰', 'Time clock', '8 h / 45 h.'], ['🌕', 'Poya day', '1.5× pay.'], ['📅', 'Annual leave', '14 days.']],
      tech: [['Payroll systems', 'Auto-deduct 8 %', ''], ['Online EPF statements', 'Member balance', ''], ['HRIS', 'Service years for gratuity', ''], ['Time and attendance', 'Hours limits', '']],
      map: [['You drop 8 coins', 'Employee EPF 8 %', ''], ['Employer drops 12', 'Employer EPF 12 %', ''], ['Second jar 3', 'ETF 3 %', ''], ['Envelope', 'Gratuity', '']],
      reality: 'Statutory rates and thresholds change by amendment; payroll should always check the current gazette rather than rely on remembered numbers.'
    },
    C: {
      intro: 'Percentages on total earnings; years of service.',
      math: `<div class="formula">EPF = 8 % (employee) + 12 % (employer) = 20 % · ETF = 3 % (employer) · take-home = 92 % · employer cost = 115 %</div>
        <div class="formula">EPF balance: b ← (b + 12 × 0.20 × earnings) × (1 + r), r ≥ 2.5 %</div>
        <div class="formula">gratuity (≥ 5 years) = salary / 2 × years (monthly-rated) · 14 × daily wage × years (others); surcharge 10–30 % if late</div>`,
      diagram: {
        w: 1100, h: 220, title: 'Where 150 000 of earnings goes', desc: 'Contributions and costs.',
        nodes: [['g', 10, 80, 200, 60, 'Earnings 150 000', 'total monthly', 'blue'], ['e', 270, 20, 220, 60, 'Employee EPF 8 %', '12 000 deducted', 'purple'], ['r', 270, 140, 220, 60, 'Employer EPF 12 %', '18 000 added', 'amber'], ['t', 560, 140, 220, 60, 'Employer ETF 3 %', '4 500', 'green'], ['h', 560, 20, 220, 60, 'Take-home 138 000', '92 %', 'blue'], ['c', 850, 80, 230, 60, 'Employer cost 172 500', '115 %', 'red']],
        edges: [['g', 'e', ''], ['g', 'r', ''], ['e', 'h', ''], ['r', 't', ''], ['t', 'c', ''], ['h', 'c', '']]
      },
      legend: [['purple', 'Employee'], ['amber', 'Employer'], ['red', 'Total cost']]
    },
    D: {
      intro: 'Check a weekly rota against the hours rules, split earnings into EPF, ETF, take-home pay and employer cost, grow an EPF balance with interest, compute a gratuity, and add late-payment surcharges. The sliders set monthly earnings and years of service.',
      whatif: 'With 4 years of service, what gratuity is due? And with 5?',
      reality: 'Many employers pay more than the statutory minimums (for example a full month per year of service) as part of total reward.'
    },
    E: [
      ['Social security', 'Income when earnings stop.', 'Why.', 'EPF, ETF, gratuity', 'Risks', 'Protection', 'Hours.'],
      ['Shop and office', 'Hours, holidays.', 'Limits.', '8 h / 45 h; 1.5 holidays', 'Rota', 'Compliance', 'Pay.'],
      ['EPF and ETF', '8 + 12 and 3 %.', 'Contributions.', '12 000; 18 000; 4 500', 'Earnings', 'Cost', 'Grow.'],
      ['EPF balance', 'Interest ≥ 2.5 %.', 'Savings.', '4.13 m after 10 years', 'Contributions', 'Balance', 'Exit.'],
      ['Gratuity', 'Half a month per year.', 'Leaving pay.', '1 080 000', 'Years, salary', 'Gratuity', 'Late.'],
      ['Surcharge & refunds', '10–30 %; refund rules.', 'Enforcement.', '15 % at two months', 'Delay', 'Penalty', 'Done.']
    ],
    F: [
      { term: 'Shop and Office Employees Act', alias: ['shop and office employees act', 'hours of work', 'weekly holiday', 'half-holiday', 'public holiday', 'poya day', 'annual leave', 'meal interval'], def: 'Sets ≤ 8 h a day and ≤ 45 h a week, meal intervals and weekly, public, Poya and annual holidays.', purpose: 'Protect shop and office staff.', how: 'Limits and entitlements.', example: 'One whole and one half-holiday a week.', related: 'EPF', deep: '<p>Weekly holidays are paid if at least 28 hours were worked.</p>' },
      { term: 'Employees’ Provident Fund (EPF)', alias: ['epf', 'employees provident fund', 'provident fund', 'epf act'], def: 'Compulsory retirement fund: employee 8 %, employer 12 % of total earnings.', purpose: 'Retirement security.', how: 'Monthly contributions; interest ≥ 2.5 %.', example: '150 000 → 30 000 a month.', related: 'ETF', deep: '<p>Refund on retirement, incapacity, migration, pensionable job, marriage (women).</p>' },
      { term: 'Employees’ Trust Fund (ETF)', alias: ['etf', 'employees trust fund', 'trust fund', 'etf act'], def: 'Employer-funded scheme: 3 % of total earnings.', purpose: 'Additional security.', how: 'Monthly employer contribution.', example: '150 000 → 4 500.', related: 'EPF', deep: '<p>Withdraw at most once every five years, except over 60 or emigrating.</p>' },
      { term: 'Gratuity', alias: ['gratuity', 'payment of gratuity act', 'end of service benefit'], def: 'A lump sum after ≥ 5 years: half a month per year (monthly-rated) or 14 days’ wage per year.', purpose: 'Reward long service.', how: 'Pay within 30 days.', example: '180 000 × 12 / 2 = 1 080 000.', related: 'Surcharge', deep: '<p>Some categories receive one month per year.</p>' },
      { term: 'Surcharge', alias: ['surcharge', 'late payment', 'arrears'], def: 'Extra percentage owed when gratuity or wages are paid late.', purpose: 'Enforce prompt payment.', how: 'Gratuity: 10, 15, 20, 25, 30 % by delay.', example: 'Two months late → 15 %.', related: 'Gratuity', deep: '<p>Late wages under the shop and office act: 20–50 %.</p>' },
      { term: 'Total earnings', alias: ['total earnings', 'contributory earnings', 'allowances'], def: 'The base for EPF and ETF: salary, cost-of-living and other allowances, food, commissions.', purpose: 'Define what is contributory.', how: 'Sum monthly items.', example: 'Salary + COLA + commission.', related: 'EPF', deep: '<p>Excluding allowances understates contributions.</p>' },
      { term: 'Social security', alias: ['social security', 'nominee', 'nomination', 'refund'], def: 'A secure income replacing earnings interrupted by retirement, incapacity or death.', purpose: 'Protect workers and dependants.', how: 'EPF, ETF, gratuity, nominees.', example: 'Balance paid to nominees.', related: 'EPF', deep: '<p>Multiple nominees share equally.</p>' }
    ],
    G: function () {
      const H = VCS.hrm, c = H.contrib(150000), g = H.gratuity(12, 180000), wk = [8, 8, 8, 8, 8, 5], bad = [9, 8, 8, 8, 8, 4];
      return {
        intro: 'Earnings 150 000 a month; a 12-year leaver on 180 000; a daily worker on 2 500 for 8 years.',
        steps: [
          ['Contributions', `<div class="calc">EPF employee 8 % = ${c.epfEe} · employer 12 % = ${c.epfEr} · ETF 3 % = ${c.etf}</div>`],
          ['Take-home and cost', `<div class="calc">take-home ${c.takeHome} · employer cost ${c.cost}</div>`],
          ['EPF after 10 years at 2.5 %', `<div class="calc">${H.epfBalance(150000, 10)}</div>`],
          ['Gratuity', `<div class="calc">180 000 / 2 × 12 = ${g} · 14 × 2 500 × 8 = ${H.gratuity(8, 2500, false)} · 4 years → ${H.gratuity(4, 180000)}</div>`],
          ['Late and hours', `<div class="calc">two months late → ${Math.round(H.surcharge(2) * 100)} % = ${Math.round(g * H.surcharge(2))} · rota 45 h ok: ${H.hoursOk(wk).ok}; 9-hour day: ${H.hoursOk(bad).ok}</div>`]
        ],
        result: `<p>Monthly EPF is ${c.epf} and ETF ${c.etf}; the 12-year gratuity is ${g} plus ${Math.round(g * H.surcharge(2))} surcharge if two months late.</p>`,
        interpret: 'Employment costs 15 % more than gross earnings, and long service builds a sizeable exit liability.',
        tryit: ['Earnings 200 000: employer EPF + ETF?', '<div class="calc">24 000 + 6 000 = <span class="hl">30 000</span></div>'],
        verify: { epfEe: c.epfEe, epfEr: c.epfEr, etf: c.etf, take: c.takeHome, cost: c.cost, bal: H.epfBalance(150000, 10), g, gd: H.gratuity(8, 2500, false), g4: H.gratuity(4, 180000), s2: H.surcharge(2), s14: H.surcharge(14), ok: H.hoursOk(wk).ok, bad: H.hoursOk(bad).ok }
      };
    },
    H: {
      tables: [
        { title: 'Statutory schemes', head: ['Scheme', 'Who pays', 'Rate / rule'], rows: [['EPF (1958)', 'Employee + employer', '8 % + 12 %; interest ≥ 2.5 %'], ['ETF (1980)', 'Employer', '3 %; withdraw once per 5 years'], ['Gratuity (1983)', 'Employer', '≥ 5 years; half a month per year; within 30 days']] },
        { title: 'Shop and office holidays', head: ['Holiday', 'Rule'], rows: [['Weekly', 'One whole + one half-holiday (paid if ≥ 28 h worked)'], ['Public', 'Paid; work it → substitute day or double pay'], ['Poya', 'Holiday or ≥ 1.5× pay'], ['Annual', '14 days after year one (7 consecutive) + up to 7 casual']] },
        { title: 'Gratuity surcharge', head: ['Delay', 'Surcharge'], rows: [['≤ 1 month', '10 %'], ['1–3 months', '15 %'], ['3–6 months', '20 %'], ['6–12 months', '25 %'], ['> 12 months', '30 %']] }
      ],
      choose: { options: ['EPF', 'ETF', 'Gratuity'], questions: [['Employee contributes 8 % each month', [3, 0, 0], [1, 0, 0], 'EPF.'], ['Employer alone pays 3 % each month', [0, 3, 0], [0, 1, 0], 'ETF.'], ['A lump sum after at least five years, paid on leaving', [0, 0, 3], [0, 0, 1], 'Gratuity.']] }
    },
    I: {
      adv: [['Retirement security', 'Forced saving.'], ['Clear rules', 'Easy payroll.'], ['Long-service reward', 'Gratuity.'], ['Work–life protection', 'Hours and holidays.']],
      dis: [['Employer cost', '15 % on top of earnings.'], ['Exit liability', 'Gratuity builds up.'], ['Administration', 'Forms, deadlines.']],
      lim: [['Coverage gaps', 'Informal and household workers.'], ['Low real returns', 'Interest vs inflation.'], ['Rates change', 'Check amendments.']],
      apps: [['Payroll', ''], ['Offer letters', ''], ['Exit settlements', ''], ['Labour-tribunal claims', '']]
    },
    J: {
      defs: [['EPF', `Retirement fund: ${kw('8 % employee + 12 % employer')}.`], ['ETF', `Employer pays ${kw('3 %')} of total earnings.`], ['Gratuity', `${kw('Half a month')} per year after ${kw('5 years')}.`]],
      two: [['State the hours limits for shop and office employees.', '<p>8 a day, 45 a week.</p>'], ['When is a gratuity payable?', '<p>On leaving after ≥ 5 years; within 30 days.</p>'], ['State the weekly holiday entitlement.', '<p>One whole and one half-holiday; paid if ≥ 28 h worked.</p>']],
      five: [['Compute EPF, ETF, take-home pay and employer cost on 150 000.', '<p>12 000, 18 000, 4 500; 138 000; 172 500.</p>'], ['Compute the gratuity for 12 years on 180 000 and the surcharge if paid two months late.', '<p>1 080 000; 15 % = 162 000.</p>']],
      ten: [['Discuss the statutory social-security provisions for private-sector employees, with calculations.', '<p>Full answer.</p>']],
      numerical: [['8 % of 150 000?', '<div class="calc"><span class="hl">12 000</span></div>'], ['180 000 / 2 × 12?', '<div class="calc"><span class="hl">1 080 000</span></div>'], ['14 × 2 500 × 8?', '<div class="calc"><span class="hl">280 000</span></div>']],
      marks: '<ul class="mb-0"><li>Shop and office rules: 3.</li><li>EPF and ETF: 4.</li><li>Gratuity and surcharge: 3.</li></ul>',
      keywords: ['social security', 'shop and office employees act', '8 hours', '45 hours', 'weekly holiday', 'public holiday', 'Poya', 'annual leave', 'EPF', '8 %', '12 %', 'ETF', '3 %', 'total earnings', 'interest', 'refund', 'nominee', 'gratuity', 'five years', 'half a month', 'surcharge']
    },
    K: [
      { t: 'num', q: 'Monthly earnings 150 000. Employer EPF contribution?', a: 18000, tol: 0, why: '12 %.' },
      { t: 'num', q: 'Gratuity for 12 completed years on a monthly salary of 180 000?', a: 1080000, tol: 0, why: '180 000 / 2 × 12.' },
      { t: 'mcq', q: 'Who pays the ETF contribution?', o: ['The employer only', 'The employee only', 'Both equally', 'The state'], a: 0, why: '3 % by the employer.', no: [null, 'No.', 'No.', 'No.'] },
      { t: 'tf', q: 'True or false: an employee with 4 years of service is entitled to a statutory gratuity.', a: false, why: 'Minimum five years.' },
      { t: 'tf', q: 'True or false: a shop employee’s normal hours may not exceed 45 a week.', a: true, why: 'And 8 a day.' },
      { t: 'fill', q: 'EPF interest is credited at a rate of not less than ____ % a year.', a: ['2.5'], why: 'Minimum rate.' },
      { t: 'match', q: 'Match the rule to its value.', o: [['Employee EPF', '8 %'], ['Employer EPF', '12 %'], ['ETF', '3 %'], ['Gratuity due within', '30 days']], why: 'Key numbers.' },
      { t: 'scn', q: 'A gratuity is paid two months late. Surcharge?', o: ['15 %', '10 %', '30 %', 'None'], a: 0, why: '1–3 months late.', no: [null, 'Up to one month.', 'Over 12 months.', 'No.'] },
      { t: 'mcq', q: 'An employee works a public holiday. What is owed?', o: ['A substitute paid holiday or double pay', 'Nothing', 'Half pay', 'A gratuity'], a: 0, why: 'Shop and Office Act.', no: [null, 'No.', 'No.', 'No.'] },
      { t: 'order', q: 'Order the gratuity surcharges by delay, shortest first.', o: ['10 %', '15 %', '20 %', '25 %', '30 %'], why: 'Rising with delay.' }
    ],
    L: { scenario: 'Explain statutory social security and work-time rules with calculations.', model: '<p>“<b>Social security</b> replaces earnings interrupted by retirement, incapacity or death. The <b>Shop and Office Employees Act</b> limits normal hours to 8 a day and 45 a week, sets meal intervals, and gives one whole and one half-holiday a week (paid if at least 28 hours are worked), paid public holidays (or double pay), Poya days (or 1.5× pay) and 14 days’ annual leave. Under the <b>EPF Act</b> the employee pays 8 % and the employer 12 % of total earnings: on 150 000 that is 12 000 and 18 000, leaving take-home pay of 138 000. Interest is at least 2.5 %, giving about 4.13 m after ten years. The <b>ETF</b> adds 3 % (4 500) paid by the employer, so employment costs 172 500. The <b>Gratuity Act</b> pays half a month per year after five years (180 000 / 2 × 12 = 1 080 000) within 30 days, with surcharges of 10–30 % if late.”</p>', checklist: ['Social security', 'Hours limits', 'Holidays', 'EPF rates', 'ETF', 'Interest', 'Gratuity formula', 'Surcharges'] },
    M: {
      myths: [['ETF is deducted from salary.', 'Employer pays it.', ''], ['Gratuity is paid after any service.', 'Minimum five years.', ''], ['EPF is on basic salary only.', 'Total earnings incl. allowances.', ''], ['45 hours means any daily split.', 'Also ≤ 8 a day.', ''], ['Gratuity can be paid whenever.', 'Within 30 days or surcharge.', '']],
      sheet: { def: 'Statutory hours, holidays and social security.', flow: 'earnings → 8 % / 12 % / 3 % → balance → exit: refund + gratuity', points: ['8 h a day, 45 h a week.', 'EPF 8 % + 12 %.', 'ETF 3 % (employer).', 'Interest ≥ 2.5 %.', 'Gratuity: half a month × years, ≥ 5 years.', 'Surcharge 10–30 %.'], keywords: ['EPF', 'ETF', 'gratuity', 'surcharge'], formula: 'gratuity = salary/2 × years' }
    }
  });
})();
