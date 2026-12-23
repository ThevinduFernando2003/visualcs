/* VisualCS content — research methodology in computing: the scientific method, classifying research by area, approach and nature, quantitative vs qualitative research, the main methods (action research, case study, survey, experiment), key elements of experiments, questionnaire concerns with sample size and response rate, and how to write a methodology section (sections A–M). Simulation: js/viz/research-methodology.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const SCI = ['Pose the question using existing knowledge', 'Formulate a hypothesis — a tentative answer', 'Deduce consequences and make predictions', 'Test the hypothesis by experiments and evaluations', 'Repeat 2–4 with modifications until results agree', 'Finalise the findings and publish'];
  const NATURE = [['Purely theoretical', 'Develop theories and explain their consequences'], ['Descriptive', 'Evaluate existing theories and the state of the art against data'], ['Exploratory', 'Explore an entirely new area or problem'], ['Explanatory', 'Clarify phenomena and relationships between aspects'], ['Causal', 'Assess cause-and-effect between factors'], ['Normative', 'Improve an object via recommendations, standards or algorithms'], ['Problem-solving', 'Resolve a problem with a novel solution'], ['Development and application', 'Novel developments and constructions']];
  const METHODS = [['Experiment', 'Investigate causal relationships in a controlled environment', 'Quantitative'], ['Survey', 'Questionnaires and interviews; sample size and audience matter', 'Quantitative or mixed'], ['Case study', 'In-depth exploration generating much data; generalise from detail', 'Qualitative'], ['Action research', 'Act and understand at the same time, iterating and reflecting', 'Qualitative or mixed']];
  const RULES = [['Action research', /\b(while (we|i) (deploy|introduce|change)|improve (our|the team'?s?) (practice|process)|iterat\w* (in|with) the team|in our own)\b/], ['Experiment', /\b(effect of|impact of|faster|reduce[sd]?|improve[sd]? (accuracy|latency|performance)|compare the effectiveness|causes?|versus|vs\.?)\b/], ['Survey', /\b(opinion|attitude|how many|perception|satisfaction|views of|percentage of)\b/], ['Case study', /\b(how and why|in (one|a single|a specific) (organi[sz]ation|company|hospital)|in depth|lessons from)\b/]];
  const methodFor = q => { const s = q.toLowerCase(); for (const [m, re] of RULES) if (re.test(s)) return m; return 'Case study'; };
  const QUESTIONS = ['Does caching reduce page-load latency versus no caching?', 'What is the opinion of employees about fitness facilities in the IT industry?', 'How and why did one company adopt microservices?', 'Can we improve our team’s code-review practice while we introduce a new tool?', 'Compare the effectiveness of different loyalty programmes on repeat customers'];
  /** Cochran’s sample size for a proportion, with finite-population correction. */
  function sampleSize(e, { p = 0.5, z = 1.96, N = Infinity } = {}) { const n0 = z * z * p * (1 - p) / (e * e); const n = Number.isFinite(N) ? n0 / (1 + (n0 - 1) / N) : n0; return { n0, n, need: Math.ceil(n) }; }
  /** Invitations needed for a target number of responses at a response rate. */
  const invites = (need, rate) => Math.ceil(need / rate);
  /** Margin of error achieved by n responses. */
  const margin = (n, { p = 0.5, z = 1.96 } = {}) => z * Math.sqrt(p * (1 - p) / n);
  const EXPERIMENT = ['A hypothesis the experiment will confirm or refute', 'Reasonable assumptions', 'Experimental set-up', 'Quantitative measurements', 'Analysis of measured data', 'Reporting observations and discussion', 'Reproducibility'];
  const QUESTIONNAIRE = ['Target audience', 'Medium (online, paper, interview)', 'Response rate', 'Ensuring anonymity', 'Collecting sensitive information'];
  VCS.resmeth = { SCI, NATURE, METHODS, RULES, methodFor, QUESTIONS, sampleSize, invites, margin, EXPERIMENT, QUESTIONNAIRE };

  VCS.defineTopic('research-methodology', {
    tagline: 'Methodology is the <b>blueprint</b> of a study: follow the <b>scientific method</b>, choose a <b>quantitative, qualitative or mixed</b> approach and a method — <b>experiment, survey, case study or action research</b> — then plan data collection and analysis.',
    A: {
      what: 'Once you have a motivation, background, problem and objectives, you select research methods and define the methodology. Research methodology is “the systematic method to resolve a research problem through data gathering using various techniques, providing an interpretation of data gathered and drawing conclusions about the research data” — essentially the blueprint of a study (Murthy and Bhojanna, 2009). The scientific method underlies it: pose the question using existing knowledge; formulate a hypothesis, a tentative answer; deduce consequences and make predictions; test the hypothesis by experiments and evaluations; repeat the formulate–predict–test steps with modifications until consistent agreement is reached; and finalise and publish the findings. Research can be classified by area (memory and caching, artificial intelligence, cryptography…), by approach (the specific methods used: case study, experiment, proof) and by nature: purely theoretical (developing theories and their consequences), descriptive (evaluating existing theories and the state of the art against experimental data), exploratory (an entirely new area or problem), explanatory (clarifying phenomena and relationships), causal (cause and effect between factors), normative (improving something through recommendations, standards or algorithms), problem-solving (a novel solution to a problem) and development and application studies (novel constructions). Quantitative research is associated with measurement, stems from the natural sciences, tests hypotheses, and requires consistency, accuracy and reproducibility. Qualitative research, often associated with case studies and surveys, aims to increase understanding of a focus area rather than explain it, and repeatability can be hard; mixed methods combine the two. The main methods are action research — pursuing actions and understanding them at the same time, iterating the process while refining methods, data and interpretation and reflecting on the ongoing action; case studies — in-depth exploration that generates a large amount of data and generalises from the details observed; surveys — typically questionnaires and interviews, where sample size and the sample audience matter; and experiments — investigating causal relationships in a controlled environment under reasonable assumptions. An experiment needs a hypothesis it will confirm or refute, reasonable assumptions, an experimental set-up, quantitative measurements, analysis of the measured data, reporting of observations and discussion, and reproducibility. A questionnaire must consider its target audience, medium, response rate, anonymity and the collection of sensitive information. The sample size for estimating a proportion to within a margin of error e at 95% confidence is n₀ = z²p(1 − p)/e² with z = 1.96; p = 0.5 is the safe assumption, giving 385 for ±5%. For a finite population N the correction n = n₀/(1 + (n₀ − 1)/N) lowers it — 323 for a population of 2000 — and dividing by the expected response rate gives the invitations to send (1077 at 30%). Writing the methodology means selecting the approach (quantitative, qualitative or mixed), describing the strategy that will reach the objectives (experiments to measure parameters, models, architectures, algorithms), and explaining how data will be collected and analysed.',
      why: 'Reviewers judge whether your conclusions can be trusted by your methodology; the wrong method, or a survey too small, can invalidate a whole project.',
      problem: 'Choose and justify how to gather and analyse evidence that answers the research question.',
      where: 'Methodology chapters, experimental design, user surveys, industrial case studies, practice improvement projects.',
      happens: 'Question → hypothesis → classify the research → approach (quant/qual/mixed) → method → design (set-up, sample) → collect → analyse → conclude.',
      model: '<b>A recipe for an investigation:</b> the question is the dish, the method is the cooking technique — bake (experiment), taste-test a crowd (survey), study one chef closely (case study), or improve while cooking (action research).',
      outcomes: ['Define research methodology and the scientific method.', 'Classify research by area, approach and nature.', 'Contrast quantitative and qualitative research.', 'Choose among experiment, survey, case study and action research.', 'Size a survey and write a methodology section.']
    },
    B: {
      title: 'Sizing a staff survey',
      story: 'A student wants the share of 2000 IT employees satisfied with their company’s fitness facilities to within ±5% at 95% confidence. Cochran gives 1.96² × 0.25 / 0.05² = 384.2; the finite-population correction for 2000 staff lowers it to 323. Past surveys got a 30% response rate, so she sends 1077 invitations, anonymously, by email. A second question — does a caching layer reduce page-load time? — calls for a controlled experiment, not a survey.',
      life: [['🧪', 'A cooking test', 'Experiment.'], ['📋', 'Customer feedback form', 'Survey.'], ['🔍', 'A detective on one case', 'Case study.'], ['🔁', 'Coaching while playing', 'Action research.'], ['🗳️', 'Opinion polls', 'Sample size.']],
      tech: [['Online forms', 'Survey medium', ''], ['A/B testing', 'Online experiments', ''], ['Interview coding', 'Qualitative analysis', ''], ['Statistics packages', 'Quantitative analysis', '']],
      map: [['Dish', 'Question', ''], ['Technique', 'Method', ''], ['Ingredients', 'Data', ''], ['Tasting', 'Analysis', '']],
      reality: 'National opinion polls famously use about 1000 respondents for ±3% — the population size barely matters once it is large.'
    },
    C: {
      intro: 'Match the method to the question; size the sample to the precision you need.',
      math: `<div class="formula">n₀ = z²·p(1 − p) / e² &nbsp;·&nbsp; n = n₀ / (1 + (n₀ − 1)/N) &nbsp;·&nbsp; invitations = ⌈n / response rate⌉</div>
        <div class="formula">margin e = z·√(p(1 − p)/n)</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Choosing a methodology', desc: 'Question and hypothesis, nature of the research, approach, method, design, data and analysis.',
        nodes: [['q', 10, 70, 170, 60, 'Question', 'hypothesis', 'slate'], ['n', 220, 70, 170, 60, 'Nature', 'causal, exploratory…', 'purple'], ['a', 430, 70, 170, 60, 'Approach', 'quant / qual / mixed', 'blue'], ['e', 640, 10, 180, 50, 'Experiment', 'cause, control', 'green'], ['s', 640, 74, 180, 50, 'Survey', 'sample size', 'amber'], ['c', 640, 138, 180, 50, 'Case / action', 'depth, iteration', 'red'], ['d', 870, 70, 210, 60, 'Collect & analyse', 'conclude', 'slate']],
        edges: [['q', 'n', ''], ['n', 'a', ''], ['a', 'e', ''], ['a', 's', ''], ['a', 'c', ''], ['e', 'd', ''], ['s', 'd', ''], ['c', 'd', '']]
      },
      legend: [['green', 'Experiment'], ['amber', 'Survey'], ['red', 'Case study / action research'], ['blue', 'Approach']]
    },
    D: {
      intro: 'Step through the scientific method, classify research, pick methods for five questions, and size a survey — change the margin of error and see the sample grow.',
      whatif: 'Halve the margin of error: how many more responses do you need?',
      reality: 'Cochran’s formula assumes a random sample; convenience samples need more care than more size.'
    },
    E: [
      ['Methodology', 'Blueprint of a study.', 'Trustworthy conclusions.', 'Murthy & Bhojanna', 'Problem', 'Plan', 'Science.'],
      ['Scientific method', 'Question, hypothesis, predict, test, repeat, publish.', 'Systematic.', 'Iterate', 'Question', 'Findings', 'Classify.'],
      ['Classify research', 'Area, approach, nature.', 'Position the work.', 'Causal, exploratory…', 'Study', 'Class', 'Approach.'],
      ['Quant vs qual', 'Measure vs understand.', 'Right evidence.', 'Mixed', 'Question', 'Approach', 'Method.'],
      ['Methods', 'Experiment, survey, case study, action research.', 'Fit the question.', 'Control, sample', 'Question', 'Method', 'Design.'],
      ['Survey design', 'Sample size, response rate.', 'Precision.', 'Cochran', 'Margin', 'n, invites', 'Done.']
    ],
    F: [
      { term: 'Research methodology', alias: ['research methodology', 'methodology', 'research design'], def: 'The systematic plan for resolving a research problem through data gathering, interpretation and conclusions.', purpose: 'Trustworthy answers.', how: 'Approach, strategy, data collection and analysis.', example: 'Experiment with five runs.', related: 'Scientific method', deep: '<p>The blueprint of a study.</p>' },
      { term: 'Scientific method', alias: ['scientific method', 'hypothesis testing cycle'], def: 'Question, hypothesis, prediction, test, repeat, publish.', purpose: 'Systematic knowledge.', how: 'Iterate until agreement.', example: 'Caching hypothesis.', related: 'Hypothesis', deep: '<p>Falsifiable predictions.</p>' },
      { term: 'Quantitative research', alias: ['quantitative research', 'quantitative'], def: 'Measurement-based research testing hypotheses.', purpose: 'Objective, reproducible evidence.', how: 'Experiments, statistics.', example: 'Latency in ms.', related: 'Qualitative research', deep: '<p>Consistency, accuracy, reproducibility.</p>' },
      { term: 'Qualitative research', alias: ['qualitative research', 'qualitative', 'mixed methods'], def: 'Research that seeks understanding through words, cases and observation.', purpose: 'Depth and context.', how: 'Interviews, case studies.', example: 'Why teams adopt tools.', related: 'Case study', deep: '<p>Repeatability is hard.</p>' },
      { term: 'Experiment', alias: ['experiment', 'controlled experiment'], def: 'Investigating cause and effect in a controlled environment.', purpose: 'Causal claims.', how: 'Hypothesis, set-up, measurement, analysis, reproducibility.', example: 'Cache vs no cache.', related: 'Evaluation', deep: '<p>Reasonable assumptions.</p>' },
      { term: 'Survey', alias: ['survey', 'questionnaire', 'sample size', 'response rate', 'cochran'], def: 'Collecting data from a sample by questionnaires or interviews.', purpose: 'Opinions and prevalence.', how: 'Audience, medium, response rate, anonymity, sample size.', example: '323 of 2000.', related: 'Sampling', deep: '<p>n₀ = z²p(1−p)/e².</p>' },
      { term: 'Case study and action research', alias: ['case study', 'action research'], def: 'In-depth study of a case; or acting and studying at the same time.', purpose: 'Rich understanding; practical improvement.', how: 'Much data; iterate and reflect.', example: 'One firm’s migration.', related: 'Qualitative', deep: '<p>Generalise carefully.</p>' }
    ],
    G: function () {
      const M = VCS.resmeth, s = M.sampleSize(0.05), sN = M.sampleSize(0.05, { N: 2000 }), inv = M.invites(sN.need, 0.3), s3 = M.sampleSize(0.03), mf = M.QUESTIONS.map(M.methodFor), me = M.margin(400);
      return {
        intro: 'Methods for questions; a survey sized to ±5%.',
        steps: [
          ['Pick methods', `<div class="calc">${M.QUESTIONS.map((q, k) => `${q.slice(0, 50)}… → ${mf[k]}`).join('\n')}</div>`],
          ['Cochran', `<div class="calc">1.96² × 0.25 / 0.05² = ${s.n0.toFixed(1)} → ${s.need}</div>`],
          ['Finite population 2000', `<div class="calc">${s.n0.toFixed(1)} / (1 + ${(s.n0 - 1).toFixed(1)}/2000) = ${sN.n.toFixed(1)} → ${sN.need}</div>`],
          ['Invitations at 30%', `<div class="calc">⌈${sN.need}/0.3⌉ = ${inv}</div>`],
          ['Tighter margin', `<div class="calc">±3% → ${s3.need} responses</div>`]
        ],
        result: `<p>${sN.need} responses, ${inv} invitations; ±3% would need ${s3.need}.</p>`,
        interpret: 'Precision costs quadratically: halving the margin quadruples the sample.',
        tryit: ['What margin does 400 responses give (p = 0.5)?', `<div class="calc">1.96 × √(0.25/400) = <span class="hl">±${(me * 100).toFixed(1)}%</span></div>`],
        verify: { s, sN, inv, s3, mf, me }
      };
    },
    H: {
      tables: [
        { title: 'Research methods', head: ['Method', 'What', 'Typical approach'], rows: VCS.resmeth.METHODS },
        { title: 'Nature of research', head: ['Kind', 'Aim'], rows: VCS.resmeth.NATURE }
      ],
      choose: { options: ['Experiment', 'Survey', 'Case study'], questions: [['Does algorithm A run faster than B?', [3, 0, 0], [1, 0, 0], 'Controlled.'], ['What share of developers use AI tools?', [0, 3, 1], [0, 1, 0], 'Prevalence.'], ['How did one bank migrate to the cloud, and why?', [0, 1, 3], [0, 0, 1], 'Depth.']] }
    },
    I: {
      adv: [['Rigour', 'Systematic and repeatable.'], ['Fit', 'Method matches question.'], ['Precision', 'Sample size planned.'], ['Defensible', 'Reviewers trust it.']],
      dis: [['Cost', 'Large samples, lab time.'], ['Trade-offs', 'Control vs realism.'], ['Ethics approval', 'Human-subject studies need clearance and time.']],
      lim: [['Random sampling assumed', 'Bias remains.'], ['Qualitative generalisation', 'Limited.'], ['Low response rates', 'Non-response bias.']],
      apps: [['Methodology chapters', ''], ['User studies', ''], ['Performance experiments', ''], ['Industry case studies', '']]
    },
    J: {
      defs: [['Research methodology', `The ${kw('systematic blueprint')} for gathering and interpreting data to resolve a research problem.`], ['Experiment', `Investigating ${kw('causal relationships')} in a controlled environment.`], ['Action research', `${kw('Acting and understanding at the same time')}, iterating and reflecting.`]],
      two: [['Quantitative vs qualitative?', '<p>Measure and test vs understand and explore.</p>'], ['Four research methods?', `<p>${kw('Action research, case study, survey, experiment')}.</p>`], ['Two questionnaire concerns?', '<p>Response rate, anonymity (also audience, medium, sensitive data).</p>']],
      five: [['Explain the scientific method.', '<p>Six steps with iteration.</p>'], ['Key elements of an experiment.', '<p>Hypothesis, assumptions, set-up, measurement, analysis, reporting, reproducibility.</p>']],
      ten: [['Design the methodology for a research question of your choice, justifying approach, method, sample and analysis.', '<p>Classification, approach, method, design, sample size, analysis, ethics.</p>']],
      numerical: [['±4% at 95%, p = 0.5: n?', '<div class="calc">1.96²×0.25/0.0016 = 600.25 → <span class="hl">601</span></div>'], ['300 needed, 25% response: invitations?', '<div class="calc"><span class="hl">1200</span></div>']],
      marks: '<ul class="mb-0"><li>Definitions: 2.</li><li>Classification and approaches: 4.</li><li>Methods and design: 4.</li></ul>',
      keywords: ['methodology', 'scientific method', 'hypothesis', 'theoretical', 'descriptive', 'exploratory', 'explanatory', 'causal', 'normative', 'quantitative', 'qualitative', 'mixed', 'experiment', 'survey', 'case study', 'action research', 'sample size', 'response rate']
    },
    K: [
      { t: 'mcq', q: 'Which method investigates causal relationships in a controlled environment?', o: ['Experiment', 'Survey', 'Case study', 'Literature review'], a: 0, why: 'Control.', no: [null, 'Opinions.', 'Depth.', 'Not empirical.'] },
      { t: 'num', q: 'Cochran sample size for ±5% at 95% confidence, p = 0.5 (round up)?', a: 385, tol: 0, why: '384.16 → 385.' },
      { t: 'tf', q: 'True or false: qualitative research mainly aims to increase understanding rather than to explain by measurement.', a: true, why: 'Understanding.' },
      { t: 'mcq', q: 'Research that explores an entirely new area is…', o: ['Exploratory', 'Normative', 'Causal', 'Descriptive'], a: 0, why: 'New area.', no: [null, 'Recommendations.', 'Cause–effect.', 'Evaluates existing.'] },
      { t: 'num', q: 'You need 240 responses and expect a 40% response rate. Invitations?', a: 600, tol: 0, why: '240/0.4.' },
      { t: 'order', q: 'Order the scientific method.', o: ['Pose the question', 'Formulate a hypothesis', 'Deduce predictions', 'Test the hypothesis', 'Publish findings'], why: 'Steps.' },
      { t: 'match', q: 'Match the question to the method.', o: [['Opinion of employees about facilities', 'Survey'], ['Does caching reduce latency?', 'Experiment'], ['How and why one firm adopted a tool', 'Case study'], ['Improve our practice while changing it', 'Action research']], why: 'Fit.' },
      { t: 'fill', q: 'Halving the margin of error multiplies the required sample by about ____.', a: ['4', 'four'], why: 'n ∝ 1/e².' },
      { t: 'scn', q: 'A survey of 2000 staff needs ±5%. Why is the sample below 385?', o: ['Finite-population correction', 'Higher confidence', 'Lower response rate', 'p = 1'], a: 0, why: 'n₀/(1 + (n₀−1)/N).', no: [null, 'Would increase.', 'Affects invites.', 'Degenerate.'] },
      { t: 'mcq', q: 'Which is a key concern for questionnaires?', o: ['Ensuring anonymity', 'Pipeline depth', 'Compiler flags', 'Cache size'], a: 0, why: 'Questionnaire design.', no: [null, 'No.', 'No.', 'No.'] }
    ],
    L: { scenario: 'Explain how you would choose and write the methodology for a computing research project.', model: '<p>“<b>Methodology</b> is the blueprint for resolving the problem through data gathering, interpretation and conclusions, built on the <b>scientific method</b>: question, hypothesis, predictions, testing, iteration, publication. I classify the research by area, approach and nature (theoretical, descriptive, <b>exploratory</b>, explanatory, <b>causal</b>, normative, problem-solving, development). I choose a <b>quantitative</b>, <b>qualitative</b> or mixed approach and a method: an <b>experiment</b> for causal questions (hypothesis, set-up, measurement, analysis, <b>reproducibility</b>), a <b>survey</b> for opinions (audience, medium, <b>response rate</b>, anonymity, with n₀ = z²p(1−p)/e²), a <b>case study</b> for depth, or <b>action research</b> to improve practice while studying it. The section states the approach, strategy, data collection and analysis.”</p>', checklist: ['Definition', 'Scientific method', 'Classification', 'Quant vs qual', 'Experiment', 'Survey', 'Sample size', 'Case study', 'Action research', 'Data collection', 'Analysis'] },
    M: {
      myths: [['Surveys can answer causal questions.', 'Use experiments.', ''], ['Bigger populations need much bigger samples.', 'Barely, once large.', ''], ['Qualitative means unscientific.', 'Different evidence.', ''], ['One run of an experiment is enough.', 'Repeat and report.', ''], ['Methodology is just the tools used.', 'It is the whole plan.', '']],
      sheet: { def: 'The blueprint of how a study gathers and interprets evidence.', flow: 'question → hypothesis → nature → approach → method → design → collect → analyse', points: ['Scientific method.', 'Eight natures.', 'Quant/qual/mixed.', 'Four methods.', 'n₀ = z²p(1−p)/e².'], keywords: ['experiment', 'survey', 'case study', 'action research'], formula: 'n₀ = 1.96²·0.25/e²' }
    }
  });
})();
