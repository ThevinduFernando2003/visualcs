/* VisualCS content — psychology foundations: definition (psyche + logos), the four goals (describe, explain, predict, influence) and their research methods, branches, the philosophical roots East and West, and the early schools from Wundt's structuralism to functionalism, psychoanalysis, behaviourism, cognitive and sociocultural psychology (sections A–M). Simulation: js/viz/psychology-foundations.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const GOALS = [['Describe', 'What is happening?', 'Systematic observation and recording', 'Naturalistic observation, surveys, case studies'], ['Explain', 'Why is it happening?', 'Identify causes and mechanisms', 'Experiments, theories, neuroscience, genetics'], ['Predict', 'What will happen next?', 'Forecast behaviour from patterns', 'Longitudinal studies, regression, machine learning'], ['Influence', 'How can we change it?', 'Apply knowledge to improve behaviour and well-being', 'Therapy, behavioural interventions, education, policy']];
  /** Classify a research question by goal from its wording (first matching cue wins, most specific first). */
  const CUES = [[3, ['reduce', 'increase', 'improve', 'help', 'intervention', 'programme', 'training', 'change']], [2, ['will', 'likely', 'predict', 'forecast', 'risk of', 'chance']], [1, ['why', 'cause', 'because', 'effect of', 'lead to', 'influence on']], [0, ['how often', 'how many', 'what', 'which', 'describe', 'how much', 'proportion']]];
  function classify(q) { const s = q.toLowerCase(); for (const [g, ws] of CUES) if (ws.some(w => s.includes(w))) return g; return 0; }
  const QUESTIONS = ['How often do students check their phones during a lecture?', 'Why does sleep loss lower exam performance?', 'Which first-year students are likely to drop out?', 'Does a mindfulness programme reduce exam anxiety?', 'What proportion of engineers report burnout?', 'Is screen time a cause of poorer attention?'];
  /** Prediction example: least-squares line of exam score on weekly study hours. */
  const STUDY = [[2, 48], [4, 55], [5, 60], [6, 58], [8, 70], [9, 72], [11, 79], [12, 85]];
  function fit(pts = STUDY) {
    const n = pts.length, mx = pts.reduce((a, p) => a + p[0], 0) / n, my = pts.reduce((a, p) => a + p[1], 0) / n;
    let sxy = 0, sxx = 0, syy = 0; pts.forEach(([x, y]) => { sxy += (x - mx) * (y - my); sxx += (x - mx) ** 2; syy += (y - my) ** 2; });
    const b = sxy / sxx, a = my - b * mx; return { a, b, r: sxy / Math.sqrt(sxx * syy), predict: x => a + b * x };
  }
  const METHODS = [['Naturalistic observation', 'Describe', 'Real behaviour in context', 'Observer bias; no causes'], ['Survey / questionnaire', 'Describe', 'Many people quickly', 'Self-report bias'], ['Case study', 'Describe / explain', 'Depth on rare cases', 'Hard to generalise'], ['Experiment', 'Explain', 'Cause and effect by manipulating a variable', 'Artificial settings'], ['Longitudinal study', 'Predict', 'Change over time', 'Slow, drop-out'], ['Regression / machine learning', 'Predict', 'Quantified forecasts', 'Correlation is not causation'], ['Intervention trial', 'Influence', 'Tests whether a change works', 'Ethics, cost']];
  const HISTORY = [[-400, 'Plato (428–347 BC)', 'Knowledge is innate; mind–body dualism'], [-350, 'Aristotle (384–322 BC)', 'Mind (anima) as the body’s function; the child is an “empty slate”'], [-300, 'Eastern roots', 'Hindu philosophy and yoga, Buddhist Abhidhamma (mind and mental states), Confucian moral cultivation'], [1640, 'Descartes (1596–1650)', 'Dualism: mind and body interact'], [1879, 'Wundt — structuralism', 'First psychology laboratory, Leipzig; elements of consciousness by introspection'], [1890, 'James — functionalism', 'What the mind is for: adaptation to real life'], [1900, 'Freud — psychodynamic', 'Unconscious conflicts, psychosexual stages'], [1913, 'Watson — behaviourism', 'Only observable behaviour; conditioning (Pavlov, later Skinner)'], [1950, 'Humanistic', 'Maslow and Rogers: free will, growth, self-actualisation'], [1967, 'Cognitive', 'Mind as information processor (Neisser): memory, thinking, problem-solving'], [1980, 'Sociocultural', 'Vygotsky’s ideas: culture and social context shape mind']];
  const BRANCHES = [['Clinical / counselling', 'Assess and treat psychological distress'], ['Developmental', 'Change across the lifespan'], ['Social', 'How others influence us'], ['Cognitive', 'Memory, perception, thinking'], ['Biological / neuro', 'Brain, nerves, hormones, genes'], ['Educational', 'Learning and teaching'], ['Industrial–organisational', 'People at work: selection, motivation, teams'], ['Health', 'Behaviour and physical health'], ['Forensic', 'Psychology and the law']];
  VCS.psyfound = { GOALS, CUES, classify, QUESTIONS, STUDY, fit, METHODS, HISTORY, BRANCHES };

  VCS.defineTopic('psychology-foundations', {
    tagline: 'Psychology is the <b>scientific study of mind and behaviour</b>, with four goals — <b>describe, explain, predict, influence</b> — and a history that runs from Plato and the Abhidhamma to <b>Wundt’s 1879 laboratory</b> and the schools that followed.',
    A: {
      what: 'The word psychology comes from the Greek psyche (mind, soul or spirit) and logos (study or discourse): the study of the mind. Definitions have shifted with the field’s focus — “the science of mental life” (William James, 1892), “the study of behaviour” (John B. Watson, 1913), “the dynamic interaction between the individual and their environment” (Kurt Lewin, 1935) — and today the American Psychological Association defines it as the science of behaviour and mental processes. Psychology is called a “hub science” because it links medicine, the social sciences and education. Its purpose is captured by four goals. Describe: systematically observe and record behaviour, building a clear, shared baseline through naturalistic observation, surveys and questionnaires, and case studies — for example, observing how different teaching methods change student engagement. Explain: identify the causes and mechanisms behind behaviour, using theories (behaviourism’s conditioning, cognitive psychology’s mental processes), biological factors (neuroscience, genetics) and social and environmental influences (Bandura’s social learning through observation and modelling, Bronfenbrenner’s ecological systems from family to culture); experiments, which manipulate one variable while controlling others, are the main tool for cause and effect. Predict: build models that forecast future behaviour, through longitudinal studies that follow people over time and statistical models such as regression and machine learning — for example, predicting academic performance from study habits, prior achievement and background, or relapse risk in addiction treatment. Influence (or control): apply psychological knowledge to change behaviour for the better through therapy, behavioural interventions, education, health campaigns and policy. The goals build on each other: you cannot explain what you have not described, and influence works best when you can predict. A research question usually reveals its goal: “how often…?” describes, “why…?” explains, “will… / how likely…?” predicts, and “does this programme reduce…?” influences. Psychology has many branches — clinical and counselling, developmental, social, cognitive, biological and neuropsychology, educational, industrial–organisational, health, forensic and sports psychology — each with specialised versions of the four goals. Its roots are philosophical. In Greece, Plato (428–347 BC) held that much knowledge is innate and separated mind from body (dualism); Aristotle (384–322 BC) saw the mind (anima) as the form of the body and the newborn as an empty slate shaped by experience. In the East, Hindu philosophy and yoga explored the mind and inner self; Buddhist philosophy analysed consciousness, craving as the source of suffering and the path to liberation, with the Abhidhamma Pitaka cataloguing mind and mental states; Confucian thought tied the heart and mind to moral cultivation and social harmony. René Descartes (1596–1650) revived dualism, picturing mind and body interacting. Psychology became a separate science when Wilhelm Wundt founded the first psychological laboratory at Leipzig in 1879; his structuralism, carried to Cornell by Edward Titchener, tried to analyse consciousness into basic elements by trained introspection — Titchener’s students claimed over 40 000 distinct sensations — but introspection proved unreliable. Functionalism (William James) asked instead what the mind is for — how mental processes help us adapt — and studied behaviour in real life. Sigmund Freud’s psychodynamic psychology emphasised unconscious conflicts and early childhood. Behaviourism (Watson, building on Pavlov, then Skinner) rejected the unobservable mind and studied observable behaviour and conditioning. The humanistic movement (Maslow, Rogers) stressed free will and personal growth; the cognitive revolution (Neisser’s Cognitive Psychology, 1967) returned to the mind as an information processor; and sociocultural psychology (inspired by Vygotsky) stressed how culture and social interaction shape thinking. Modern psychology combines these perspectives.',
      why: 'Every later topic — approaches, personality, emotions, stress, attitudes — uses these goals and methods; exam questions ask for definitions, the four goals with examples, branches and the early schools.',
      problem: 'Study minds scientifically, though thoughts cannot be seen directly.',
      where: 'Clinical practice, education, workplaces, product design, public health, the law.',
      happens: 'Describe behaviour → explain its causes → predict future behaviour → influence it for well-being; schools of thought supply the explanations.',
      model: '<b>A weather service:</b> it first records the weather (describe), then models why storms form (explain), forecasts tomorrow (predict), and issues warnings so people can act (influence). Psychology does the same for behaviour.',
      outcomes: ['Define psychology and its origin.', 'State and illustrate the four goals.', 'Match research methods to goals.', 'Name the main branches.', 'Trace the philosophical roots and early schools.']
    },
    B: {
      title: 'Four questions about phones in lectures',
      story: 'A researcher first counts how often students check their phones in a lecture: about every six minutes (describe). Next she runs an experiment — half the class leaves phones outside — and finds lower recall when phones are present, pointing to divided attention (explain). Following a cohort for a year, she builds a regression model that forecasts end-of-year grades from phone use and study hours (predict). Finally she trials a “phones in the basket” policy with reminders and measures whether grades rise (influence). Each step answers a different goal of psychology, and each needs a different method.',
      life: [['📱', 'Screen-time reports', 'Describe.'], ['🧪', 'Drug trials', 'Explain cause.'], ['🎓', 'Drop-out early warning', 'Predict.'], ['🚭', 'Anti-smoking campaigns', 'Influence.'], ['🧘', 'Mindfulness apps', 'Influence.']],
      tech: [['Observation', 'Describe', ''], ['Experiment', 'Explain', ''], ['Regression', 'Predict', ''], ['Intervention', 'Influence', ''], ['Introspection', 'Wundt’s method', '']],
      map: [['Recording the weather', 'Describe', ''], ['Storm physics', 'Explain', ''], ['Forecast', 'Predict', ''], ['Warnings', 'Influence', '']],
      reality: 'Psychology’s replication crisis (from about 2011) pushed the field towards pre-registration, larger samples and open data — better description and explanation before prediction and influence.'
    },
    C: {
      intro: 'Four goals, each with its methods.',
      math: `<div class="formula">psychology = psyche (mind) + logos (study)</div>
        <div class="formula">prediction example: ŷ = a + b·x (least squares) &nbsp;·&nbsp; r measures how well x predicts y</div>`,
      diagram: {
        w: 1100, h: 180, title: 'The four goals of psychology', desc: 'Describe what happens, explain why, predict what will happen, and influence behaviour for well-being.',
        nodes: [['d', 20, 60, 220, 60, 'Describe', 'observation, surveys', 'blue'], ['e', 300, 60, 220, 60, 'Explain', 'experiments, theory', 'purple'], ['p', 580, 60, 220, 60, 'Predict', 'longitudinal, regression', 'amber'], ['i', 860, 60, 220, 60, 'Influence', 'interventions, therapy', 'green']],
        edges: [['d', 'e', 'causes'], ['e', 'p', 'patterns'], ['p', 'i', 'act']]
      },
      legend: [['blue', 'Describe'], ['purple', 'Explain'], ['amber', 'Predict'], ['green', 'Influence']]
    },
    D: {
      intro: 'Walk the four goals, sort research questions by goal, match methods, fit a prediction line, and travel from Plato to the cognitive revolution.',
      whatif: 'Change the study hours: what score does the regression predict, and does that prove studying causes the score?',
      reality: 'The goal classifier reads cue words in the question; real research questions need judgement.'
    },
    E: [
      ['Definition', 'Science of mind and behaviour.', 'Know the field.', 'Hub science', 'Behaviour', 'Scope', 'Goals.'],
      ['Describe', 'Observe and record.', 'Baseline.', 'Case study', 'Behaviour', 'Data', 'Explain.'],
      ['Explain', 'Find causes.', 'Mechanisms.', 'Experiment', 'Data', 'Theory', 'Predict.'],
      ['Predict', 'Forecast.', 'Anticipate.', 'Regression', 'Patterns', 'Forecast', 'Influence.'],
      ['Influence', 'Apply knowledge.', 'Well-being.', 'Intervention', 'Forecast', 'Change', 'History.'],
      ['History', 'Philosophy → schools.', 'Context.', 'Introspection', 'Ideas', 'Modern field', 'Done.']
    ],
    F: [
      { term: 'Psychology', alias: ['psychology', 'psyche', 'logos', 'definition of psychology'], def: 'The scientific study of mind and behaviour.', purpose: 'Understand, explain, predict and influence behaviour.', how: 'Empirical methods.', example: 'APA definition.', related: 'Goals', deep: '<p>From psyche (mind) + logos (study).</p>' },
      { term: 'Four goals of psychology', alias: ['goals of psychology', 'describe', 'explain', 'predict', 'influence', 'control'], def: 'Describe, explain, predict and influence behaviour.', purpose: 'Structure research.', how: 'Each uses different methods.', example: 'Phones in lectures.', related: 'Methods', deep: '<p>Each builds on the previous goal.</p>' },
      { term: 'Research methods', alias: ['observation', 'naturalistic observation', 'survey', 'case study', 'experiment', 'longitudinal study'], def: 'Ways of gathering evidence.', purpose: 'Serve the goals.', how: 'Observation and surveys describe; experiments explain; longitudinal studies predict.', example: 'Experiment manipulates one variable.', related: 'Statistics', deep: '<p>Correlation does not prove causation.</p>' },
      { term: 'Structuralism', alias: ['structuralism', 'wundt', 'titchener', 'introspection'], def: 'Analysing consciousness into elements by introspection.', purpose: 'First scientific psychology.', how: 'Trained self-observation.', example: 'Leipzig 1879.', related: 'Functionalism', deep: '<p>Introspection proved unreliable.</p>' },
      { term: 'Functionalism', alias: ['functionalism', 'william james'], def: 'Studying what the mind does to help us adapt.', purpose: 'Practical psychology.', how: 'Behaviour in real life.', example: 'James, Principles of Psychology.', related: 'Behaviourism', deep: '<p>Influenced by Darwin.</p>' },
      { term: 'Behaviourism', alias: ['behaviourism', 'behaviorism', 'watson', 'skinner', 'pavlov'], def: 'Studying only observable behaviour and learning by conditioning.', purpose: 'Objective science.', how: 'Stimulus–response.', example: 'Watson 1913.', related: 'Approaches', deep: '<p>Dominated until the cognitive revolution.</p>' },
      { term: 'Dualism and tabula rasa', alias: ['dualism', 'tabula rasa', 'empty slate', 'plato', 'aristotle', 'descartes', 'abhidhamma'], def: 'Mind and body as separate; the mind starts empty and learns from experience.', purpose: 'Philosophical roots.', how: 'Plato, Descartes; Aristotle.', example: 'Nature vs nurture debate.', related: 'History', deep: '<p>Eastern roots: Hindu, Buddhist, Confucian thought.</p>' }
    ],
    G: function () {
      const P = VCS.psyfound, cls = P.QUESTIONS.map(P.classify), f = P.fit();
      return {
        intro: 'Classifying questions and fitting a prediction.',
        steps: [
          ['Classify by goal', `<div class="calc">${P.QUESTIONS.map((q, k) => `${q} → ${P.GOALS[cls[k]][0]}`).join('\n')}</div>`],
          ['Fit a line', `<div class="calc">score = ${f.a.toFixed(2)} + ${f.b.toFixed(3)} × hours · r = ${f.r.toFixed(3)}</div>`],
          ['Predict', `<div class="calc">10 hours → ${f.predict(10).toFixed(1)} · 3 hours → ${f.predict(3).toFixed(1)}</div>`],
          ['Caution', '<div class="calc">a strong r supports prediction, not causation — an experiment is needed to explain</div>']
        ],
        result: `<p>Study hours predict exam scores closely (r = ${f.r.toFixed(2)}), giving ${f.predict(10).toFixed(0)} for 10 hours a week.</p>`,
        interpret: 'Prediction is a different goal from explanation: motivated students may both study more and score higher.',
        tryit: ['Which goal: “Will this applicant stay more than two years?”', `<div class="calc"><span class="hl">${P.GOALS[P.classify('Will this applicant stay more than two years?')][0]}</span></div>`],
        verify: { cls, a: f.a, b: f.b, r: f.r, p10: f.predict(10), wundt: P.HISTORY.find(h => h[1].startsWith('Wundt'))[0] }
      };
    },
    H: {
      tables: [
        { title: 'The four goals', head: ['Goal', 'Question', 'Aim', 'Methods'], rows: VCS.psyfound.GOALS },
        { title: 'Methods and the goals they serve', head: ['Method', 'Goal', 'Strength', 'Weakness'], rows: VCS.psyfound.METHODS }
      ],
      choose: { options: ['Survey', 'Experiment', 'Longitudinal study'], questions: [['How common is test anxiety among first-years?', [3, 0, 1], [1, 0, 0], 'Describe.'], ['Does caffeine cause better recall?', [0, 3, 0], [0, 1, 0], 'Cause needs manipulation.'], ['Does childhood shyness predict adult anxiety?', [0, 0, 3], [0, 0, 1], 'Follow over time.']] }
    },
    I: {
      adv: [['Scientific', 'Testable claims.'], ['Practical', 'Improves lives.'], ['Integrative', 'Hub science.'], ['Many methods', 'Fit to question.']],
      dis: [['Unobservable mind', 'Indirect measures.'], ['Replication problems', 'Small samples.'], ['Ethical limits', 'Some experiments impossible.']],
      lim: [['Cultural bias', 'WEIRD samples.'], ['Prediction ≠ cause', 'Correlations.'], ['Self-report', 'Bias.']],
      apps: [['Therapy', ''], ['Education', ''], ['Workplaces', ''], ['Public health', '']]
    },
    J: {
      defs: [['Psychology', `The ${kw('scientific study of mind and behaviour')}.`], ['Structuralism', `Wundt’s school analysing consciousness into ${kw('elements by introspection')}.`], ['Functionalism', `James’ school studying ${kw('what the mind does')} to help us adapt.`]],
      two: [['Who founded the first psychology laboratory, and when?', `<p>${kw('Wundt, Leipzig, 1879')}.</p>`], ['Origin of the word psychology?', `<p>${kw('Psyche + logos')}.</p>`], ['Goal of a longitudinal study?', `<p>${kw('Prediction')}.</p>`]],
      five: [['Explain the four goals of psychology with examples.', '<p>Describe (observation), explain (experiment), predict (longitudinal/regression), influence (intervention).</p>'], ['Compare structuralism and functionalism.', '<p>Elements of consciousness by introspection vs adaptive functions in real life.</p>']],
      ten: [['Trace the development of psychology from philosophy to a science.', '<p>Plato, Aristotle, Eastern roots, Descartes; Wundt 1879; functionalism, psychodynamic, behaviourism, humanistic, cognitive, sociocultural.</p>']],
      numerical: [['Least-squares line through the study data: score at 10 h?', '<div class="calc"><span class="hl">≈ 76</span></div>'], ['Which goal: “Does a reminder app reduce procrastination?”', '<div class="calc"><span class="hl">Influence</span></div>']],
      marks: '<ul class="mb-0"><li>Definition: 2.</li><li>Goals and methods: 4.</li><li>History: 4.</li></ul>',
      keywords: ['psyche', 'logos', 'describe', 'explain', 'predict', 'influence', 'observation', 'experiment', 'longitudinal', 'Wundt', 'structuralism', 'introspection', 'functionalism', 'behaviourism', 'dualism']
    },
    K: [
      { t: 'mcq', q: 'The word psychology comes from…', o: ['psyche (mind) + logos (study)', 'psyche + logic', 'physis + logos', 'Latin persona'], a: 0, why: 'Greek roots.', no: [null, 'No.', 'Physics.', 'That is personality.'] },
      { t: 'mcq', q: 'Which goal does an experiment mainly serve?', o: ['Explain', 'Describe', 'Predict', 'Influence'], a: 0, why: 'Cause and effect.', no: [null, 'Observation.', 'Longitudinal.', 'Interventions.'] },
      { t: 'tf', q: 'True or false: Wundt founded the first psychology laboratory in Leipzig in 1879.', a: true, why: 'Structuralism.' },
      { t: 'fill', q: 'Structuralism studied consciousness through trained ____.', a: ['introspection'], why: 'Self-observation.' },
      { t: 'order', q: 'Order the goals of psychology.', o: ['Describe', 'Explain', 'Predict', 'Influence'], why: 'Each builds on the last.' },
      { t: 'match', q: 'Match the thinker.', o: [['Wundt', 'Structuralism'], ['James', 'Functionalism'], ['Watson', 'Behaviourism'], ['Freud', 'Psychodynamic']], why: 'Schools.' },
      { t: 'mcq', q: '“Will this patient relapse within a year?” is a question of…', o: ['Prediction', 'Description', 'Explanation', 'Influence'], a: 0, why: 'Forecast.', no: [null, 'No.', 'Not why.', 'Not change.'] },
      { t: 'mcq', q: 'Who saw the newborn mind as an empty slate?', o: ['Aristotle', 'Plato', 'Descartes', 'Wundt'], a: 0, why: 'Tabula rasa.', no: [null, 'Innate knowledge.', 'Dualism.', 'No.'] },
      { t: 'num', q: 'Using score = 40 + 3 × hours, the predicted score for 12 study hours?', a: 76, tol: 0.01, why: '40 + 36.' },
      { t: 'scn', q: 'A school wants to know whether a peer-mentoring scheme lowers drop-out. Which goal and method fit best?', o: ['Influence — an intervention trial', 'Describe — a survey', 'Explain — introspection', 'Predict — a case study'], a: 0, why: 'Testing a change.', no: [null, 'Does not test the scheme.', 'Unreliable.', 'Not suited.'] }
    ],
    L: { scenario: 'Define psychology and explain its goals and history.', model: '<p>“<b>Psychology</b> — from psyche (mind) and logos (study) — is the scientific study of mind and behaviour. It has four <b>goals</b>: to <b>describe</b> behaviour through observation, surveys and case studies; to <b>explain</b> it by finding causes with experiments and theories; to <b>predict</b> it with longitudinal studies and regression; and to <b>influence</b> it through therapy and interventions. Its roots lie in <b>Plato</b> (innate knowledge, dualism), <b>Aristotle</b> (empty slate), Eastern traditions such as the <b>Abhidhamma</b>, and <b>Descartes</b>. It became a science with <b>Wundt’s</b> Leipzig laboratory in <b>1879</b> (<b>structuralism</b>, introspection), followed by <b>functionalism</b> (James), <b>psychodynamic</b> psychology (Freud), <b>behaviourism</b> (Watson, Skinner), humanistic, <b>cognitive</b> and sociocultural psychology.”</p>', checklist: ['Psyche + logos', 'Definition', 'Describe', 'Explain', 'Predict', 'Influence', 'Methods', 'Branches', 'Plato/Aristotle', 'Eastern roots', 'Wundt 1879', 'Structuralism', 'Functionalism', 'Behaviourism', 'Cognitive'] },
    M: {
      myths: [['Psychology is just common sense.', 'Many intuitions fail tests.', ''], ['Psychology is only therapy.', 'Many branches.', ''], ['Correlation shows cause.', 'Needs experiments.', ''], ['Psychology began with Freud.', 'Wundt 1879 and earlier philosophy.', ''], ['Introspection is reliable.', 'It was abandoned for that reason.', '']],
      sheet: { def: 'Scientific study of mind and behaviour.', flow: 'describe → explain → predict → influence', points: ['Psyche + logos.', 'Wundt 1879 Leipzig.', 'Structuralism → functionalism.', 'Behaviourism 1913.', 'Cognitive 1967.'], keywords: ['goals', 'methods', 'structuralism', 'functionalism', 'behaviourism'], formula: 'describe → explain → predict → influence' }
    }
  });
})();
