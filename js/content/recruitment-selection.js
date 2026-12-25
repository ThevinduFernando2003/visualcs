/* VisualCS content — recruitment and selection: defining requirements, the employee value proposition, internal and external sources, writing adverts (AIDA), the recruiting yield pyramid and cost per hire, the selection process as a series of hurdles, choosing methods by cost, speed and quality, weighted interview scoring, interview question types and biases, and placement and induction (sections A–M). Simulation: js/viz/recruitment-selection.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('recruitment-selection', {
    tagline: '<b>Recruitment</b> attracts a pool of suitable candidates; <b>selection</b> chooses the one whose knowledge, skills, abilities and other characteristics best fit the job. Work back from the hires you need through each stage’s pass rate and you know how many applicants to attract, what each hire costs, and where the process leaks.',
    A: {
      what: '<p><b>Recruitment</b> attracts the right pool of candidates; <b>selection</b> chooses the right KSAOs from that pool. Together they aim to hire the right type and number of employees effectively and efficiently, in four stages: <b>define requirements</b> (from HR planning, job analysis, the job description and specification, terms and pay), <b>attract candidates</b>, <b>select</b>, then <b>place and induct</b>. A recruitment policy guides sources, methods, conditions and equal opportunity. Candidates are drawn by the <b>employee value proposition</b> (EVP): the distinctive package of direct and indirect rewards and appeal of the job. <b>Internal</b> sources (job posting, skills inventories, replacement charts, referrals, former employees) are cheaper, faster and motivating but narrow the pool; <b>external</b> sources (advertisements, agencies, job fairs, campus recruiting, e-recruitment) bring new ideas at higher cost. A good advertisement follows <b>AIDA</b>: attract Attention, create Interest, create Desire, stimulate Action, and states the organisation, the job, the person required, pay and benefits, location and how to apply.</p><p>Each stage passes only a fraction of candidates forward, so planners use a <b>recruiting yield pyramid</b>: if 80 % of offers are accepted, 40 % of interviews lead to offers, half of shortlisted candidates are interviewed and a quarter of applicants are shortlisted, then 8 hires need 10 offers, 25 interviews, 50 shortlisted and 200 applicants. The <b>selection ratio</b> (hires/applicants, 0.04 here) and <b>cost per hire</b> (total recruiting costs/hires) measure the process. Selection is a series of hurdles: applications, screening, information gathering, comparison, tests and interviews, assessment, references and background checks, decision, medical check, offer. Methods are chosen by <b>cost, speed and quality</b> (validity): structured interviews, work samples, ability tests and assessment centres predict performance well; unstructured interviews do so poorly and graphology hardly at all. Panels score candidates against weighted criteria taken from the job specification. Interviewers use open, probing, behavioural (“tell me about a time…”), hypothetical and capability questions, avoid leading, multiple and discriminatory questions, and guard against the <b>halo</b> and <b>horns</b> effects. Placement and <b>induction</b> then help the new employee become productive quickly.</p>',
      why: 'A bad hire costs salary, training, lost output and the cost of replacing them; a good one compounds for years. A measured process also protects fairness and the law.',
      problem: 'Attract enough suitable candidates and choose the best fit, quickly, cheaply and fairly.',
      where: 'Graduate intakes, technical hiring, high-volume retail and call-centre hiring, executive search, internal promotions.',
      happens: 'Requirements (JD, JS) → EVP and sources → advert → applications → screening → tests and interviews → scoring → references → offer → induction.',
      model: '<b>A funnel for a football trial:</b> posters bring 200 hopefuls; coaches shortlist 50 on video; 25 play a trial match; 10 are offered places; 8 sign. Each coach scores players against the same criteria, weighted towards what the team most needs, so a spectacular trick does not blind them to poor positioning (halo effect).',
      outcomes: ['Distinguish recruitment and selection.', 'Compare internal and external sources.', 'Write an AIDA advert.', 'Compute a yield pyramid, selection ratio and cost per hire.', 'Choose selection methods by cost, speed and quality.', 'Score candidates on weighted criteria and avoid bias.']
    },
    B: {
      title: 'Hiring eight engineers',
      story: 'A firm needed eight engineers. Past data showed 80 % of offers were accepted, 40 % of interviews led to an offer, half of the shortlisted candidates were interviewed and a quarter of applicants were shortlisted. Working back gave 10 offers, 25 interviews, 50 shortlisted and 200 applicants, so the advert had to reach far more than eight people. The advert led with a headline about building payment systems used by millions, described the team, the person required, the salary range and hybrid work, and ended with a clear apply link. Campus fairs, a job board, referrals and an agency cost 250 000, 120 000, 80 000 and 150 000: 600 000 in all, or 75 000 per hire. A panel scored the final three on technical skill (40 %), communication, teamwork and motivation (20 % each). Candidate B had the best technical score but weaker communication; candidate C scored 7.8 overall against A’s 7.6 and B’s 7.0, and was offered the job. A two-week induction with a buddy got each new engineer shipping code in their first month.',
      life: [['⚽', 'Football trial', 'Funnel.'], ['🎣', 'Fishing net size', 'Applicant pool.'], ['📣', 'Poster that grabs you', 'AIDA.'], ['🏅', 'Judges’ scorecards', 'Weighted criteria.'], ['✨', 'Dazzled by one trick', 'Halo effect.']],
      tech: [['Applicant tracking systems', 'Workday, Greenhouse', ''], ['Job boards, LinkedIn', 'Sourcing', ''], ['Online tests', 'Ability, coding', ''], ['Video interviews', 'Screening', '']],
      map: [['Posters', 'Advertising', ''], ['Hopefuls', 'Applicants', ''], ['Trial match', 'Work sample', ''], ['Scorecards', 'Weighted scoring', ''], ['Signing', 'Offer and acceptance', '']],
      reality: 'Yield ratios vary by role and market; for scarce skills, offer acceptance can fall well below 50 %, which doubles the top of the pyramid.'
    },
    C: {
      intro: 'Work back from hires; score forward from criteria.',
      math: `<div class="formula">candidates at stage i = ⌈candidates at stage i+1 / pass rate<sub>i</sub>⌉ (work back from hires)</div>
        <div class="formula">selection ratio = hires / applicants &nbsp;·&nbsp; cost per hire = total recruiting cost / hires</div>
        <div class="formula">weighted score = Σ score<sub>c</sub> × weight<sub>c</sub> / Σ weight<sub>c</sub></div>`,
      diagram: {
        w: 1100, h: 220, title: 'Recruitment and selection', desc: 'Four stages.',
        nodes: [['d', 10, 80, 230, 60, 'Define requirements', 'JD, JS, terms, pay', 'blue'], ['a', 280, 80, 230, 60, 'Attract', 'EVP, sources, AIDA advert', 'purple'], ['s', 550, 80, 260, 60, 'Select', 'screen, test, interview, check', 'amber'], ['p', 850, 80, 240, 60, 'Place and induct', 'onboard, buddy', 'green']],
        edges: [['d', 'a', ''], ['a', 's', ''], ['s', 'p', '']]
      },
      legend: [['purple', 'Recruitment'], ['amber', 'Selection'], ['green', 'Onboarding']]
    },
    D: {
      intro: 'Build the yield pyramid back from the hires, compare internal and external sources, compose an AIDA advert, walk candidates over the selection hurdles, compare methods by cost, speed and quality, and score three finalists on weighted criteria. The sliders set the number of hires and the offer acceptance rate.',
      whatif: 'If offer acceptance falls to 50 %, how many applicants are needed for 8 hires?',
      reality: 'Many firms track time-to-hire and quality of hire (performance after a year) alongside cost per hire.'
    },
    E: [
      ['Requirements', 'JD, JS, terms.', 'Define.', 'from HRP', 'Plan', 'Brief', 'Attract.'],
      ['Sources & EVP', 'Internal vs external.', 'Attract.', 'referral, campus', 'Brief', 'Pool', 'Advert.'],
      ['Yield pyramid', 'Work back from hires.', 'Volume.', '200 → 8', 'Pass rates', 'Applicants', 'Hurdles.'],
      ['Selection hurdles', 'Screen to offer.', 'Choose.', '10 steps', 'Pool', 'Shortlist', 'Methods.'],
      ['Methods', 'Cost, speed, quality.', 'Validity.', 'work sample', 'Constraints', 'Method', 'Score.'],
      ['Weighted scoring', 'Criteria × weights.', 'Decide fairly.', 'C = 7.8', 'Scores', 'Ranking', 'Done.']
    ],
    F: [
      { term: 'Recruitment vs selection', alias: ['recruitment', 'selection', 'hiring', 'talent acquisition'], def: 'Recruitment attracts a pool of candidates; selection chooses among them.', purpose: 'Fill vacancies with the right people.', how: 'Attract, then filter.', example: 'Advert (recruitment); interview (selection).', related: 'HR planning', deep: '<p>Recruitment is positive (more applicants); selection is negative (rejects most).</p>' },
      { term: 'Employee value proposition', alias: ['evp', 'employee value proposition', 'employer brand', 'employer branding'], def: 'The distinctive package of rewards and appeal that an employer offers.', purpose: 'Attract and retain candidates.', how: 'Direct and indirect rewards, culture, growth.', example: 'Impactful work, hybrid, learning budget.', related: 'Total reward', deep: '<p>The employer brand is how that proposition is perceived.</p>' },
      { term: 'Internal and external sources', alias: ['internal recruitment', 'external recruitment', 'job posting', 'referral', 'campus recruitment', 'e-recruitment', 'agency', 'skills inventory'], def: 'Internal: existing staff, referrals, former employees. External: adverts, agencies, fairs, campuses, online.', purpose: 'Choose where to look.', how: 'Weigh cost, speed, diversity, motivation.', example: 'Promote internally; hire graduates from campus.', related: 'Make or buy', deep: '<p>Referrals are cheap and retain well but can reduce diversity.</p>' },
      { term: 'AIDA advertisement', alias: ['aida', 'job advertisement', 'advert', 'advertising'], def: 'An advert that gains Attention, builds Interest, creates Desire and prompts Action.', purpose: 'Attract the right applicants.', how: 'Headline, organisation, job, person, pay, location, action.', example: '“Build payments used by millions”.', related: 'EVP', deep: '<p>Clear person requirements discourage unsuitable applicants.</p>' },
      { term: 'Recruiting yield pyramid', alias: ['yield pyramid', 'yield ratio', 'recruiting funnel', 'selection ratio', 'cost per hire', 'time to hire'], def: 'The stage-by-stage pass rates that determine how many applicants are needed for a number of hires.', purpose: 'Plan recruiting volume and cost.', how: 'Divide back from hires by each pass rate.', example: '8 hires ← 10 ← 25 ← 50 ← 200.', related: 'Cost per hire', deep: '<p>Selection ratio near 0 means a very selective process.</p>' },
      { term: 'Selection methods', alias: ['selection methods', 'structured interview', 'assessment centre', 'assessment center', 'work sample', 'ability test', 'psychometric test', 'personality test', 'references'], def: 'Tools to predict job performance: interviews, tests, work samples, assessment centres, references.', purpose: 'Choose the best candidate.', how: 'Trade cost, speed and validity.', example: 'A coding test plus a structured interview.', related: 'Validity', deep: '<p>Combining a valid test with a structured interview predicts better than either alone.</p>' },
      { term: 'Interview bias', alias: ['halo effect', 'horns effect', 'interview bias', 'first impression', 'similar to me'], def: 'Systematic errors such as one trait colouring the whole judgement (halo, horns).', purpose: 'Recognise threats to fairness.', how: 'Structured questions, scoring rubrics, panels.', example: 'A confident talker rated high on technical skill.', related: 'Rater errors', deep: '<p>Also first-impression, similar-to-me and contrast effects.</p>' }
    ],
    G: function () {
      const H = VCS.hrm, p = H.pyramid(8, H.RATES), cph = H.costPerHire([250000, 120000, 80000, 150000], 8), sr = H.selectionRatio(8, p[0]), sc = H.CANDS.map(c => H.weighted(c[1], H.CWEIGHT)), p50 = H.pyramid(8, [0.25, 0.5, 0.4, 0.5]);
      return {
        intro: '8 hires; pass rates: applicants → shortlist 25 %, shortlist → interview 50 %, interview → offer 40 %, offer → accept 80 %. Costs 250 000 + 120 000 + 80 000 + 150 000. Criteria weights 40/20/20/20.',
        steps: [
          ['Offers', `<div class="calc">⌈8 / 0.8⌉ = ${p[3]}</div>`],
          ['Interviews', `<div class="calc">⌈${p[3]} / 0.4⌉ = ${p[2]}</div>`],
          ['Shortlisted and applicants', `<div class="calc">⌈${p[2]} / 0.5⌉ = ${p[1]} · ⌈${p[1]} / 0.25⌉ = ${p[0]}</div>`],
          ['Selection ratio and cost per hire', `<div class="calc">8 / ${p[0]} = ${sr} · 600 000 / 8 = ${cph}</div>`],
          ['Weighted scores', `<div class="calc">${H.CANDS.map((c, k) => `${c[0]} ${sc[k]}`).join(' · ')}</div>`],
          ['If acceptance falls to 50 %', `<div class="calc">applicants needed: ${p50[0]}</div>`]
        ],
        result: `<p>Attract ${p[0]} applicants; cost ${cph} per hire; offer the job to ${H.CANDS[sc.indexOf(Math.max(...sc))][0]} (${Math.max(...sc)}).</p>`,
        interpret: 'The pyramid shows where to improve: raising offer acceptance with a better EVP shrinks every stage above it.',
        tryit: ['Applicants for 5 hires if every pass rate is 50 %?', '<div class="calc">5 ← 10 ← 20 ← 40 ← <span class="hl">80</span></div>'],
        verify: { pyr: p, sr, cph, scores: sc, p50: p50[0] }
      };
    },
    H: {
      tables: [
        { title: 'Internal vs external recruitment', head: ['Aspect', 'Internal', 'External'], rows: [['Cost', 'Low', 'Higher'], ['Speed', 'Fast', 'Slower'], ['Motivation', 'Rewards staff', 'Can demotivate insiders'], ['New ideas', 'Few', 'Many'], ['Risk', 'Known performance', 'Unknown fit']] },
        { title: 'Selection methods', head: ['Method', 'Cost', 'Speed', 'Quality (validity)'], rows: VCS.hrm.METHODS },
        { title: 'Interview questions', head: ['Type', 'Example'], rows: [['Open', 'Tell me about your last project.'], ['Probing', 'What exactly did you do?'], ['Behavioural', 'Describe a time you resolved a conflict.'], ['Hypothetical', 'What would you do if a release failed?'], ['Avoid: leading', 'You like teamwork, don’t you?']] }
      ],
      choose: { options: ['Internal', 'External', 'Either'], questions: [['A strong deputy is ready for promotion', [3, 0, 1], [1, 0, 0], 'Internal.'], ['The firm needs skills nobody inside has', [0, 3, 0], [0, 1, 0], 'External.'], ['A routine vacancy with good internal and external candidates', [1, 1, 3], [0, 0, 1], 'Either.']] }
    },
    I: {
      adv: [['Right people', 'Better performance.'], ['Planned volume', 'Yield pyramid.'], ['Fairness', 'Structured scoring.'], ['Faster productivity', 'Induction.']],
      dis: [['Costly', 'Adverts, agencies, time.'], ['Slow', 'Many hurdles.'], ['Bias risk', 'Interviews.']],
      lim: [['Prediction is imperfect', 'Validity < 1.'], ['Market conditions', 'Talent shortages.'], ['Candidate experience', 'Long processes lose applicants.']],
      apps: [['Graduate intake', ''], ['Technical hiring', ''], ['Volume hiring', ''], ['Promotions', '']]
    },
    J: {
      defs: [['Recruitment', `Attracting a ${kw('pool')} of suitable candidates.`], ['Selection ratio', `${kw('Hires / applicants')}.`], ['EVP', `The distinctive ${kw('package')} an employer offers.`]],
      two: [['Distinguish recruitment and selection.', '<p>Attract vs choose.</p>'], ['What does AIDA stand for?', '<p>Attention, Interest, Desire, Action.</p>'], ['Name two highly valid selection methods.', '<p>Work samples, structured interviews, ability tests.</p>']],
      five: [['Compute the applicants needed for 8 hires with the given yield ratios.', '<p>200.</p>'], ['Compare internal and external recruitment.', '<p>Cost, speed, motivation, ideas.</p>']],
      ten: [['Explain the recruitment and selection process with a yield calculation and weighted scoring of candidates.', '<p>Full answer.</p>']],
      numerical: [['8 hires at 80 % acceptance → offers?', '<div class="calc"><span class="hl">10</span></div>'], ['600 000 / 8 hires?', '<div class="calc"><span class="hl">75 000</span></div>'], ['Weighted score of C?', '<div class="calc"><span class="hl">7.8</span></div>']],
      marks: '<ul class="mb-0"><li>Process and sources: 3.</li><li>Yield and costs: 4.</li><li>Methods and bias: 3.</li></ul>',
      keywords: ['recruitment', 'selection', 'job description', 'job specification', 'EVP', 'internal source', 'external source', 'referral', 'AIDA', 'yield pyramid', 'selection ratio', 'cost per hire', 'screening', 'structured interview', 'work sample', 'assessment centre', 'ability test', 'references', 'halo effect', 'horns effect', 'induction']
    },
    K: [
      { t: 'num', q: '8 hires needed; 80 % of offers accepted. How many offers?', a: 10, tol: 0, why: '8/0.8.' },
      { t: 'num', q: 'Total recruiting costs 600 000 for 8 hires. Cost per hire?', a: 75000, tol: 0, why: '600 000/8.' },
      { t: 'num', q: 'Scores 8, 6, 7, 9 with weights 40, 20, 20, 20. Weighted score?', a: 7.6, tol: 0.001, why: '(320 + 120 + 140 + 180)/100.' },
      { t: 'mcq', q: 'Which selection method has the lowest validity?', o: ['Graphology', 'Work sample test', 'Structured interview', 'Ability test'], a: 0, why: 'Handwriting analysis.', no: [null, 'High.', 'High.', 'High.'] },
      { t: 'tf', q: 'True or false: recruitment aims to widen the pool; selection narrows it.', a: true, why: 'Attract vs choose.' },
      { t: 'tf', q: 'True or false: the halo effect means rating a candidate low overall because of one weakness.', a: false, why: 'That is the horns effect.' },
      { t: 'fill', q: 'The distinctive package of rewards and appeal an employer offers is its employee value ____.', a: ['proposition'], why: 'EVP.' },
      { t: 'match', q: 'Match the AIDA step to its aim.', o: [['Attention', 'Catch the eye with a headline'], ['Interest', 'Describe the job and organisation'], ['Desire', 'Show pay, benefits and growth'], ['Action', 'Tell them how to apply']], why: 'AIDA.' },
      { t: 'scn', q: 'Offer acceptance drops from 80 % to 50 %. Effect on the pyramid?', o: ['Every earlier stage must grow by 60 %', 'No change', 'Only offers change', 'Fewer applicants needed'], a: 0, why: '0.8/0.5 = 1.6.', no: [null, 'No.', 'All stages above scale.', 'Opposite.'] },
      { t: 'order', q: 'Order the four stages of recruitment and selection.', o: ['Define requirements', 'Attract candidates', 'Select candidates', 'Place and induct'], why: 'Process.' }
    ],
    L: { scenario: 'Explain how you would recruit and select eight engineers.', model: '<p>“Start by <b>defining requirements</b> from the HR plan: job description, job specification, terms and pay. <b>Attract</b> candidates with a strong <b>EVP</b> and the right mix of <b>internal</b> (referrals, postings) and <b>external</b> sources (campus, job boards, agencies), using an <b>AIDA</b> advert. Plan volume with a <b>yield pyramid</b>: at 80 % acceptance, 40 % interview-to-offer, 50 % shortlist-to-interview and 25 % applicant-to-shortlist, 8 hires need 10 offers, 25 interviews, 50 shortlisted and 200 applicants; the <b>selection ratio</b> is 0.04 and 600 000 of costs give 75 000 per hire. <b>Select</b> through hurdles using valid methods chosen on cost, speed and quality, such as a work sample and a <b>structured interview</b>, and score finalists on weighted criteria (C 7.8 beats A 7.6 and B 7.0), guarding against halo and horns effects. Finish with references, offer and <b>induction</b>.”</p>', checklist: ['Requirements', 'EVP and sources', 'AIDA', 'Yield pyramid', 'Selection ratio and cost', 'Valid methods', 'Weighted scoring', 'Bias', 'Induction'] },
    M: {
      myths: [['More applicants is always better.', 'Quality and cost matter.', ''], ['Gut feel picks the best.', 'Structured methods predict better.', ''], ['Internal hiring is always best.', 'It narrows ideas.', ''], ['The interview is the selection.', 'It is one hurdle.', ''], ['Induction is optional.', 'It speeds productivity and retention.', '']],
      sheet: { def: 'Attract a pool; choose the best fit.', flow: 'define → attract → select → induct', points: ['EVP and AIDA.', 'Internal vs external.', 'Work back through pass rates.', 'Selection ratio, cost per hire.', 'Cost, speed, quality.', 'Weighted scoring; avoid halo.'], keywords: ['EVP', 'AIDA', 'yield', 'structured interview'], formula: 'stage = ⌈next / pass rate⌉' }
    }
  });
})();
