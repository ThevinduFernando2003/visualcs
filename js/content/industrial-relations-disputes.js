/* VisualCS content — industrial relations, disputes and trade unions: the employment relationship and its four dimensions (parties, substance, structure, operation), trust and the psychological contract, causes and impact of industrial disputes, settlement by collective agreement, conciliation, arbitration and adjudication, labour tribunals and appeals, retrenchment and strike notice, trade union roles, registration and unfair labour practices, man-days lost (sections A–M). Simulation: js/viz/industrial-relations-disputes.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('industrial-relations-disputes', {
    tagline: '<b>Industrial relations</b> is the relationship between employers, employees, their unions and the state. When it breaks down you get an <b>industrial dispute</b>, which is settled on a ladder that runs from a voluntary <b>collective agreement</b> through <b>conciliation</b> and <b>arbitration</b> to legal <b>adjudication</b>. <b>Trade unions</b> give workers a collective voice.',
    A: {
      what: '<p><b>Industrial relations</b> (employment or labour relations) covers how employers and employees, individually and collectively, deal with each other and how the state regulates them. The employment relationship has four dimensions. <b>Parties</b> are the people involved: internal ones (managers, employees, their representatives, trade unions, staff associations, works councils) and external ones (employer organisations, regulatory bodies, the state). <b>Substance</b> is what the relationship is about: the job (workload, hours, autonomy), rewards, careers, communication and culture. <b>Structure</b> is its form: formal (rules, procedures) and informal (understandings, expectations, assumptions). <b>Operation</b> is how it works: patterns (management to individuals or to groups), processes (communication, consultation) and management style. <b>Trust</b> is the social capital that makes commitment possible. The <b>psychological contract</b> is the unwritten set of mutual expectations (security and fair treatment in return for effort and loyalty). Breaking it damages commitment even when the written contract is kept. Good industrial relations brings agreement, productivity, cooperation, less waste, fair practice and easier change.</p><p>An <b>industrial dispute</b> is a disagreement between employers (or their associations) and workers (or their unions) over terms of employment, conditions of work, or termination. Its causes are <b>economic</b> (pay, cost of living, bonuses, long hours), <b>managerial</b> (refusing to recognise a union, breaking agreements, ill-treatment, unfair hiring, promotion or termination, poor leadership), <b>political</b> (political influence on management or unions, rivalry between unions, government decisions) and <b>other</b> (safety, organisational change, benefits, leave). It hurts daily operations, employers, employees, the public, the national economy and international relations. A common measure is <b>man-days lost</b> = workers involved × days lost. Under Sri Lanka’s <b>Industrial Disputes Act No. 43 of 1950</b>, disputes are settled by:</p><ul><li><b>Collective agreement:</b> a written agreement between an employer and a union on terms, rights and how disputes will be settled.</li><li><b>Conciliation:</b> an informal process in which a third party persuades the two sides to agree.</li><li><b>Arbitration:</b> a formal process in which a neutral arbitrator decides.</li><li><b>Adjudication:</b> the ultimate legal remedy, in which the dispute is referred to an industrial court.</li></ul><p>A worker or union can apply to a <b>labour tribunal</b> over termination, gratuity or terms and conditions. Appeals go to the provincial High Court, then the Court of Appeal (which must decide within one year), then the Supreme Court. Other rules:</p><ul><li><b>Retrenchment</b> requires at least <b>one month’s written notice</b> to the worker and their union.</li><li>A strike or lock-out in an <b>essential industry</b> needs <b>21 days’ written notice</b>.</li><li><b>Unfair labour practices</b> are banned: forcing a worker to join or leave a union, dismissing them for union membership, or interfering with union activity.</li><li>Public-sector workers fall outside the Act and are governed by the Establishment Code.</li></ul><p>A <b>trade union</b> is an organised association of workers formed to protect their rights and interests. Its roles are political, market (wage bargaining), regulatory (setting standards), service, enhancement (developing people) and welfare. The <b>Trade Unions Ordinance No. 14 of 1935</b> provides freedom of association and requires a union to register within <b>three months</b> of being formed. People aged 16–21 may be members. Judicial officers, the armed forces, police and prison officers may not form unions. Workers join for economic and social reasons, protection of their rights, and faster handling of grievances.</p>',
      why: 'Disputes cost output, wages, reputation and sometimes the national economy. Knowing the causes and the settlement routes helps managers prevent disputes and resolve them early.',
      problem: 'Keep the employment relationship productive and settle disagreements fairly and lawfully.',
      where: 'Unionised factories and plantations, ports, transport, banks, public services, any collective bargaining.',
      happens: 'Grievance → negotiation → collective agreement, or conciliation → arbitration → adjudication; or a labour tribunal → High Court → Court of Appeal → Supreme Court.',
      model: '<b>A neighbours’ boundary quarrel:</b> they can agree over the fence (collective agreement), ask a respected neighbour to help them talk (conciliation), let an agreed referee decide (arbitration), or go to court (adjudication). Each step is more formal and less in their own hands.',
      outcomes: ['Define industrial relations and its four dimensions.', 'Explain trust and the psychological contract.', 'Classify the causes of disputes.', 'Order the settlement methods.', 'State key legal rules (21 days, one month, three months).', 'Describe trade union roles and compute man-days lost.']
    },
    B: {
      title: 'A port dispute',
      story: 'A port operator, an essential industry, announced new shift patterns without consulting staff, and in the same month turned down a bonus claim. The union counted both as breaches of the psychological contract: one is a managerial cause, the other an economic one. Talks failed, so the union served written strike notice on day 3. The earliest lawful strike day was therefore day 24, 21 days later. A conciliator from the labour department brought both sides together on day 10 and won agreement on consultation over the shifts, but the bonus claim stayed open. The parties then agreed to refer the bonus to an arbitrator, whose award gave half the claim. Meanwhile 400 workers had held a 5-day work-to-rule earlier in the year, which cost about 2 000 man-days. The final collective agreement set out the shift-consultation procedure and how future disputes would be settled, so the next disagreement could start from an agreed process.',
      life: [['🤝', 'Handshake deal', 'Collective agreement.'], ['🧑‍⚖️', 'Referee', 'Arbitrator.'], ['🏛️', 'Court', 'Adjudication.'], ['📜', 'Unwritten promises', 'Psychological contract.'], ['📣', 'Notice period', '21 days.']],
      tech: [['Employee voice platforms', 'Early warning', ''], ['Case management systems', 'Grievances', ''], ['Pulse surveys', 'Trust levels', ''], ['Online dispute resolution', 'Conciliation', '']],
      map: [['Agree over the fence', 'Collective agreement', ''], ['Neighbour helps talk', 'Conciliation', ''], ['Agreed referee', 'Arbitration', ''], ['Court', 'Adjudication', '']],
      reality: 'Most disputes are settled by negotiation or conciliation; adjudication is a last resort because it is slow and leaves a winner and a loser.'
    },
    C: {
      intro: 'Count the cost; respect the clock.',
      math: `<div class="formula">man-days lost = workers involved × days lost</div>
        <div class="formula">earliest strike day (essential industry) = notice day + 21 &nbsp;·&nbsp; retrenchment notice ≥ 1 month &nbsp;·&nbsp; union registration ≤ 3 months</div>
        <div class="formula">settlement ladder: agreement → conciliation → arbitration → adjudication (more formal, less control)</div>`,
      diagram: {
        w: 1100, h: 220, title: 'Dispute settlement ladder', desc: 'From voluntary to legal.',
        nodes: [['a', 10, 80, 220, 60, 'Collective agreement', 'parties agree', 'green'], ['c', 280, 80, 220, 60, 'Conciliation', 'third party persuades', 'blue'], ['r', 550, 80, 220, 60, 'Arbitration', 'arbitrator decides', 'amber'], ['j', 820, 80, 260, 60, 'Adjudication', 'industrial court', 'red']],
        edges: [['a', 'c', 'fails'], ['c', 'r', 'fails'], ['r', 'j', 'unresolved']]
      },
      legend: [['green', 'Voluntary'], ['amber', 'Formal'], ['red', 'Legal']]
    },
    D: {
      intro: 'Map the four dimensions and the parties, sort dispute causes, climb the settlement ladder, follow the appeal path, and count man-days lost against the 21-day notice clock. The sliders set the workers on strike and the days lost.',
      whatif: 'If 1 200 workers strike for 3 days, how many man-days are lost?',
      reality: 'Work-to-rule and go-slows cost output without being counted as a full strike day; man-days lost undercounts them.'
    },
    E: [
      ['IR meaning', 'Employer–employee relationship.', 'Scope.', 'four dimensions', 'Parties', 'Relationship', 'Trust.'],
      ['Trust & contract', 'Psychological contract.', 'Commitment.', 'unwritten promises', 'Expectations', 'Climate', 'Disputes.'],
      ['Disputes', 'Causes and impact.', 'Diagnose.', 'economic, managerial, political', 'Grievance', 'Dispute', 'Settle.'],
      ['Settlement', 'Agreement to adjudication.', 'Resolve.', 'conciliation, arbitration', 'Dispute', 'Award', 'Appeal.'],
      ['Tribunals & rules', 'Appeals, notice periods.', 'Legal limits.', '21 days; one month', 'Order', 'Final ruling', 'Unions.'],
      ['Trade unions', 'Roles, registration, rights.', 'Collective voice.', '7 roles; 3 months', 'Workers', 'Union', 'Done.']
    ],
    F: [
      { term: 'Industrial relations', alias: ['industrial relations', 'employment relations', 'labour relations', 'employee relations', 'kessler and undy', 'parties substance structure operation'], def: 'The relationship among employers, employees, unions and the state; dimensions: parties, substance, structure, operation.', purpose: 'Productive, fair employment.', how: 'Agreements, consultation, law.', example: 'A works council.', related: 'Psychological contract', deep: '<p>Structure may be formal (rules) or informal (understandings).</p>' },
      { term: 'Psychological contract', alias: ['psychological contract', 'trust', 'social capital'], def: 'The unwritten mutual expectations between employer and employee.', purpose: 'Sustain commitment.', how: 'Keep promises; communicate.', example: 'Security for loyalty.', related: 'Trust', deep: '<p>A breach destroys trust even when the written contract is kept.</p>' },
      { term: 'Industrial dispute', alias: ['industrial dispute', 'labour dispute', 'causes of disputes', 'man-days lost', 'strike', 'lock-out', 'lockout'], def: 'A disagreement between employers and workers or unions over employment terms, conditions or termination.', purpose: 'Recognise and settle.', how: 'Diagnose causes; use procedures.', example: 'A bonus claim refused.', related: 'Settlement', deep: '<p>Causes: economic, managerial, political, other.</p>' },
      { term: 'Dispute settlement', alias: ['collective agreement', 'conciliation', 'arbitration', 'adjudication', 'industrial court', 'industrial disputes act'], def: 'Collective agreement, conciliation, arbitration and adjudication.', purpose: 'Resolve disputes.', how: 'Climb the ladder.', example: 'Conciliator → arbitrator.', related: 'Labour tribunal', deep: '<p>Industrial Disputes Act No. 43 of 1950.</p>' },
      { term: 'Labour tribunal and appeals', alias: ['labour tribunal', 'high court', 'court of appeal', 'supreme court', 'appeal'], def: 'Tribunal for termination, gratuity and conditions; appeals to the High Court, Court of Appeal, Supreme Court.', purpose: 'Individual redress.', how: 'Application in writing.', example: 'Unfair dismissal claim.', related: 'Dispute settlement', deep: '<p>The Court of Appeal must decide within one year.</p>' },
      { term: 'Notice rules', alias: ['retrenchment', '21 days notice', 'strike notice', 'essential industry', 'unfair labour practice', 'unfair labour practices'], def: 'One month’s notice for retrenchment; 21 days’ written notice for strikes in essential industries; unfair labour practices banned.', purpose: 'Order and fairness.', how: 'Written notice; protect union rights.', example: 'Notice day 3 → day 24.', related: 'Trade union', deep: '<p>Dismissal only for union membership is an unfair labour practice.</p>' },
      { term: 'Trade union', alias: ['trade union', 'union', 'trade unions ordinance', 'collective bargaining', 'freedom of association'], def: 'An organised association of workers to protect their rights and interests.', purpose: 'Collective voice.', how: 'Bargaining, representation, services.', example: 'Wage bargaining.', related: 'Industrial dispute', deep: '<p>Roles: political, market, regulatory, service, enhancement, welfare; register within 3 months.</p>' }
    ],
    G: function () {
      const H = VCS.hrm;
      return {
        intro: 'A port union serves strike notice on day 3; earlier 400 workers had a 5-day action.',
        steps: [
          ['Causes', '<div class="calc">shift change without consultation → managerial · bonus refused → economic</div>'],
          ['Earliest strike', `<div class="calc">3 + 21 = day ${H.strikeDate(3)}</div>`],
          ['Man-days', `<div class="calc">400 × 5 = ${H.manDays(400, 5)}</div>`],
          ['Settlement', '<div class="calc">conciliation (shifts) → arbitration (bonus) → collective agreement</div>'],
          ['If unresolved', '<div class="calc">adjudication by an industrial court</div>']
        ],
        result: `<p>The earliest lawful strike day is day ${H.strikeDate(3)}; the earlier action cost ${H.manDays(400, 5)} man-days.</p>`,
        interpret: 'Notice periods create space for conciliation; most disputes end before adjudication.',
        tryit: ['1 200 workers × 3 days?', '<div class="calc"><span class="hl">3 600 man-days</span></div>'],
        verify: { strike: H.strikeDate(3), md: H.manDays(400, 5), md2: H.manDays(1200, 3), ladder: H.SETTLE.map(s => s[0]) }
      };
    },
    H: {
      tables: [
        { title: 'Settlement methods', head: ['Method', 'Who decides', 'Formality'], rows: [['Collective agreement', 'The parties', 'Voluntary'], ['Conciliation', 'The parties, helped by a third party', 'Informal'], ['Arbitration', 'An agreed arbitrator', 'Formal'], ['Adjudication', 'Industrial court', 'Legal']] },
        { title: 'Causes of disputes', head: ['Type', 'Examples'], rows: [['Economic', 'Wages, cost of living, bonus, long hours'], ['Managerial', 'Union non-recognition, broken agreements, ill-treatment, unfair termination'], ['Political', 'Political influence, rival unions, government action'], ['Other', 'Safety, change, benefits, leave']] },
        { title: 'Trade union roles', head: ['Role', 'Meaning'], rows: [['Political', 'Collective power to influence decisions'], ['Market', 'Wage bargaining'], ['Regulatory', 'Standards for terms and conditions'], ['Service', 'Diverse member services'], ['Enhancement', 'Developing human potential'], ['Welfare', 'Assistance to members']] }
      ],
      choose: { options: ['Conciliation', 'Arbitration', 'Adjudication'], questions: [['A third party helps both sides talk to agreement', [3, 0, 0], [1, 0, 0], 'Persuasion.'], ['Both sides agree a neutral person will decide', [0, 3, 0], [0, 1, 0], 'Award.'], ['The dispute is referred to an industrial court by written order', [0, 0, 3], [0, 0, 1], 'Legal remedy.']] }
    },
    I: {
      adv: [['Ladder of options', 'Escalate only as needed.'], ['Legal protection', 'Notice, tribunals, unfair-practice bans.'], ['Collective voice', 'Unions balance power.'], ['Agreed procedures', 'Predictable handling.']],
      dis: [['Slow', 'Court routes take years.'], ['Adversarial', 'Winners and losers.'], ['Costs', 'Lost output and wages.']],
      lim: [['Public sector excluded', 'Establishment Code applies.'], ['Informal action', 'Hard to measure.'], ['Political influence', 'Can distort outcomes.']],
      apps: [['Plantations', ''], ['Ports and transport', ''], ['Manufacturing', ''], ['Banking', '']]
    },
    J: {
      defs: [['Industrial dispute', `A disagreement between ${kw('employers and workers or unions')} over employment.`], ['Conciliation', `An ${kw('informal')} third-party process to reach agreement.`], ['Psychological contract', `${kw('Unwritten')} mutual expectations.`]],
      two: [['List Kessler and Undy’s four dimensions.', '<p>Parties, substance, structure, operation.</p>'], ['Distinguish conciliation and arbitration.', '<p>Persuade vs decide.</p>'], ['State the strike-notice rule in essential industries.', '<p>21 days’ written notice.</p>']],
      five: [['Explain the causes of industrial disputes with examples.', '<p>Economic, managerial, political, other.</p>'], ['Describe the roles of trade unions.', '<p>Political, market, regulatory, service, enhancement, welfare.</p>']],
      ten: [['Discuss industrial relations, the causes of disputes and how they are settled, including trade unions and legal provisions.', '<p>Full answer.</p>']],
      numerical: [['400 × 5?', '<div class="calc"><span class="hl">2 000 man-days</span></div>'], ['Notice on day 3 → earliest strike?', '<div class="calc"><span class="hl">day 24</span></div>'], ['1 200 × 3?', '<div class="calc"><span class="hl">3 600</span></div>']],
      marks: '<ul class="mb-0"><li>IR and dimensions: 3.</li><li>Causes and settlement: 4.</li><li>Unions and law: 3.</li></ul>',
      keywords: ['industrial relations', 'parties', 'substance', 'structure', 'operation', 'trust', 'psychological contract', 'industrial dispute', 'collective agreement', 'conciliation', 'arbitration', 'adjudication', 'labour tribunal', 'retrenchment', 'strike notice', 'unfair labour practice', 'trade union', 'man-days lost']
    },
    K: [
      { t: 'num', q: '400 workers strike for 5 days. Man-days lost?', a: 2000, tol: 0, why: '400 × 5.' },
      { t: 'num', q: 'Strike notice served on day 3 in an essential industry. Earliest lawful strike day?', a: 24, tol: 0, why: '3 + 21.' },
      { t: 'mcq', q: 'Which settlement method is an informal process where a third party persuades both sides?', o: ['Conciliation', 'Arbitration', 'Adjudication', 'Collective agreement'], a: 0, why: 'Conciliation.', no: [null, 'Arbitrator decides.', 'Court.', 'Parties alone.'] },
      { t: 'tf', q: 'True or false: public-sector employees are covered by the Industrial Disputes Act.', a: false, why: 'Establishment Code.' },
      { t: 'tf', q: 'True or false: retrenchment requires at least one month’s written notice.', a: true, why: 'Notice rule.' },
      { t: 'fill', q: 'The unwritten mutual expectations between employer and employee form the ____ contract.', a: ['psychological'], why: 'Psychological contract.' },
      { t: 'match', q: 'Match the cause to its type.', o: [['Demand for a bonus', 'Economic'], ['Refusing to recognise a union', 'Managerial'], ['Rival union politics', 'Political'], ['Unsafe work', 'Other']], why: 'Cause types.' },
      { t: 'scn', q: 'A worker is dismissed only for joining a union. This is…', o: ['An unfair labour practice', 'A lawful retrenchment', 'Conciliation', 'An interest dispute'], a: 0, why: 'Banned by the Act.', no: [null, 'No.', 'No.', 'No.'] },
      { t: 'mcq', q: 'Within how long must a new trade union apply for registration?', o: ['Three months', 'One week', 'One year', 'Five years'], a: 0, why: 'Trade Unions Ordinance.', no: [null, 'No.', 'No.', 'No.'] },
      { t: 'order', q: 'Order the settlement methods from least to most formal.', o: ['Collective agreement', 'Conciliation', 'Arbitration', 'Adjudication'], why: 'Ladder.' }
    ],
    L: { scenario: 'Discuss industrial relations and dispute settlement.', model: '<p>“<b>Industrial relations</b> is the relationship among employers, employees, unions and the state. Kessler and Undy describe four dimensions: <b>parties</b>, <b>substance</b>, <b>structure</b> and <b>operation</b>. It rests on <b>trust</b> and the <b>psychological contract</b>. <b>Disputes</b> have economic, managerial, political and other causes and hurt operations, people and the economy (400 × 5 = 2 000 man-days). Under the Industrial Disputes Act they are settled by <b>collective agreement</b>, <b>conciliation</b>, <b>arbitration</b> and finally <b>adjudication</b>. Labour tribunals hear individual claims, with appeals through the High Court, the Court of Appeal and the Supreme Court. Retrenchment needs one month’s notice; strikes in essential industries need 21 days’ notice; unfair labour practices are banned. <b>Trade unions</b>, registered within three months under the 1935 Ordinance, play political, market, regulatory, service, enhancement and welfare roles.”</p>', checklist: ['Definition', 'Four dimensions', 'Psychological contract', 'Causes', 'Settlement ladder', 'Tribunal and appeals', 'Notice rules', 'Union roles'] },
    M: {
      myths: [['Arbitration and conciliation are the same.', 'Decide vs persuade.', ''], ['Unions only cause strikes.', 'Six roles.', ''], ['The written contract is all that matters.', 'Psychological contract.', ''], ['Strikes can start any time.', '21 days’ notice in essential industries.', ''], ['Disputes are only about pay.', 'Managerial, political and other causes too.', '']],
      sheet: { def: 'Employer–employee–union–state relationship.', flow: 'grievance → agreement → conciliation → arbitration → adjudication', points: ['Parties, substance, structure, operation.', 'Psychological contract.', 'Economic, managerial, political causes.', '21 days strike notice.', 'One month retrenchment notice.', 'Union registers within 3 months.'], keywords: ['dispute', 'conciliation', 'arbitration', 'union'], formula: 'man-days = workers × days' }
    }
  });
})();
