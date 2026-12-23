/* VisualCS content — personality development: definitions (persona, Eysenck), factors (genes, environment, culture, life stage), type theories (four temperaments, Type A/B) and trait theories (Allport, Cattell, Eysenck's E and N, the Big Five), Freud's and Erikson's stage theories, heritability from twin studies, assessment methods and strategies for developing personality (sections A–M). Simulation: js/viz/personality-development.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const TRAITS = [['Openness', 'curious, imaginative, open to new ideas', 'conventional, prefers routine'], ['Conscientiousness', 'organised, dependable, self-disciplined', 'spontaneous, careless'], ['Extraversion', 'outgoing, energetic, talkative', 'reserved, quiet'], ['Agreeableness', 'warm, cooperative, trusting', 'critical, competitive'], ['Neuroticism', 'anxious, moody, easily stressed', 'calm, emotionally stable']];
  /* Ten short items on a 1–7 scale; each trait has one direct and one reverse-keyed item. [trait index, text, reverse]. */
  const ITEMS = [[2, 'outgoing and sociable', false], [3, 'critical and quarrelsome', true], [1, 'dependable and organised', false], [4, 'anxious and easily upset', false], [0, 'open to new experiences', false], [2, 'quiet and reserved', true], [3, 'sympathetic and warm', false], [1, 'disorganised and careless', true], [4, 'calm and emotionally stable', true], [0, 'conventional and uncreative', true]];
  /** Score: average the direct item and the reversed item (8 − x) for each trait. */
  function bigFive(resp) { const sum = [0, 0, 0, 0, 0]; ITEMS.forEach(([t, , rev], k) => { sum[t] += rev ? 8 - resp[k] : resp[k]; }); return sum.map(s => s / 2); }
  const SAMPLE = [6, 2, 5, 3, 7, 3, 6, 2, 5, 2];
  const level = s => (s >= 5.5 ? 'high' : s <= 2.5 ? 'low' : 'moderate');
  /** Eysenck: extraversion and neuroticism (−1 … 1) → the classical temperament. */
  function temperament(E, N) { if (E >= 0) return N >= 0 ? 'Choleric' : 'Sanguine'; return N >= 0 ? 'Melancholic' : 'Phlegmatic'; }
  const TEMPS = { Sanguine: 'stable extravert — sociable, lively, carefree', Choleric: 'unstable extravert — active, impulsive, quick-tempered', Melancholic: 'unstable introvert — moody, anxious, reserved', Phlegmatic: 'stable introvert — calm, reliable, thoughtful' };
  const PEOPLE = [['Nimali', 0.7, -0.6], ['Ruwan', 0.6, 0.7], ['Dilan', -0.7, 0.5], ['Sachini', -0.5, -0.7]];
  /* Erikson’s eight psychosocial stages [crisis, from age, to age, virtue]. */
  const ERIKSON = [['Trust vs mistrust', 0, 1.5, 'Hope'], ['Autonomy vs shame and doubt', 1.5, 3, 'Will'], ['Initiative vs guilt', 3, 5, 'Purpose'], ['Industry vs inferiority', 5, 12, 'Competence'], ['Identity vs role confusion', 12, 18, 'Fidelity'], ['Intimacy vs isolation', 18, 40, 'Love'], ['Generativity vs stagnation', 40, 65, 'Care'], ['Ego integrity vs despair', 65, 120, 'Wisdom']];
  const eriksonAt = age => ERIKSON.findIndex(s => age >= s[1] && age < s[2]);
  /** Falconer’s formula: heritability h² = 2(r_MZ − r_DZ); shared environment c² = r_MZ − h²; unique e² = 1 − r_MZ. */
  function falconer(rMZ, rDZ) { const h2 = 2 * (rMZ - rDZ); return { h2, c2: rMZ - h2, e2: 1 - rMZ }; }
  const FACTORS = [['Genetics', 'Temperament and trait levels are partly inherited'], ['Environment', 'Family, schooling, neighbourhood'], ['Socialisation', 'Learning norms from parents and peers'], ['Culture', 'Values such as individualism or collectivism'], ['Life experience', 'Successes, losses, trauma'], ['Biological factors', 'Brain, hormones, health'], ['Personal choices', 'Habits and behaviours we adopt'], ['Life stage', 'Development continues across the lifespan']];
  const ASSESS = [['Self-report inventory', 'NEO-PI, 16PF, MMPI', 'Quick, standardised', 'Social-desirability bias'], ['Projective test', 'Rorschach inkblots, TAT', 'Reveals unconscious themes', 'Low reliability'], ['Observation / interview', 'Behaviour in situations', 'Real behaviour', 'Observer bias, time']];
  VCS.personality = { TRAITS, ITEMS, bigFive, SAMPLE, level, temperament, TEMPS, PEOPLE, ERIKSON, eriksonAt, falconer, FACTORS, ASSESS };

  VCS.defineTopic('personality-development', {
    tagline: 'Personality — from the Latin <b>persona</b>, a mask — is the stable pattern of thinking, feeling and acting. It can be described by <b>types</b>, measured as <b>Big Five traits</b>, and traced through <b>Erikson’s eight stages</b>, shaped by both genes and environment.',
    A: {
      what: 'The word personality comes from the Latin persona, the mask worn by actors; in everyday speech it can mean the power to influence others, and it is studied from philosophical, sociological and psychoanalytical points of view. Definitions emphasise stable, distinctive organisation: Kempf called it the integration of systems of habits representing an individual’s adjustment to the environment; Eysenck, the relatively stable organisation of a person’s motivational dispositions arising from the interaction of biological, social and physical environment; more simply, the unique patterns of thoughts, feelings and behaviours that distinguish a person from others. Personality develops from many factors: genetics, environment, socialisation, culture, life experience, biological factors, personal choices and behaviours, and the life stage a person is in. Twin studies separate these: identical (MZ) twins share all their genes and fraternal (DZ) twins about half, so Falconer’s formula estimates heritability as h² = 2(r_MZ − r_DZ); with typical trait correlations of about 0.5 for MZ and 0.25 for DZ twins, h² ≈ 0.5 — roughly half the variation in traits is genetic, the rest mostly unique (non-shared) experience. Type theories sort people into categories. Hippocrates and Galen’s four temperaments — sanguine, choleric, melancholic and phlegmatic — survive in Eysenck’s model as the four quadrants of two dimensions, extraversion–introversion and neuroticism–stability: sanguine is the stable extravert, choleric the unstable extravert, melancholic the unstable introvert and phlegmatic the stable introvert. Friedman and Rosenman’s Type A (competitive, impatient, time-pressured) and Type B (relaxed, easy-going) types were linked to heart disease. Trait theories instead measure how much of each characteristic a person has: Allport catalogued thousands of trait words (cardinal, central and secondary traits); Cattell reduced them by factor analysis to 16 source traits (the 16PF); and modern research converges on the Big Five (OCEAN): Openness, Conscientiousness, Extraversion, Agreeableness and Neuroticism (the opposite of emotional stability). Traits are enduring patterns that distinguish people, while characteristics such as communication skills, leadership, resilience and emotional intelligence are qualities that contribute to overall personality and can be developed. Trait inventories score each trait from several items, some reverse-keyed so that agreeing lowers the score, which reduces the bias of always agreeing: on a 1–7 scale a reversed answer x counts as 8 − x. Stage theories describe development. Freud’s psychosexual stages (oral, anal, phallic, latency, genital) tie personality to early childhood. Erik Erikson’s eight psychosocial stages span the lifespan, each with a crisis whose resolution gives a virtue: trust vs mistrust (infancy, hope), autonomy vs shame and doubt (toddler, will), initiative vs guilt (preschool, purpose), industry vs inferiority (school age, competence), identity vs role confusion (adolescence, fidelity), intimacy vs isolation (young adulthood, love), generativity vs stagnation (middle adulthood, care) and ego integrity vs despair (old age, wisdom). Personality is assessed by self-report inventories (NEO-PI, 16PF, MMPI) — quick and standardised but open to social-desirability bias; by projective tests (Rorschach inkblots, Thematic Apperception Test) that seek unconscious themes but have low reliability; and by observation and interviews. Personality development is the conscious effort to improve these patterns: building self-awareness, communication and listening, confidence, a positive attitude, emotional control, good habits and goals, and seeking feedback. Its benefits include better relationships, career success, resilience and well-being.',
      why: 'Personality predicts job performance, health and relationships, and engineers work in teams of varied personalities; exam questions ask for definitions, factors, type vs trait theories, the Big Five, Erikson’s stages and development strategies.',
      problem: 'Describe and measure what makes each person consistently different, and explain how that develops.',
      where: 'Recruitment and team building, counselling, career guidance, leadership development, clinical assessment.',
      happens: 'Genes + environment → temperament → traits (Big Five) shaped through life stages → measured by inventories → developed by deliberate strategies.',
      model: '<b>A mixing desk with five sliders:</b> each person’s personality is a setting of the five Big Five sliders. Types are like presets (“rock”, “jazz”); traits let you read every slider’s exact level.',
      outcomes: ['Define personality and list the factors that shape it.', 'Contrast type and trait theories.', 'Score a Big Five profile with reverse-keyed items.', 'Describe Erikson’s eight stages.', 'Estimate heritability and choose assessment methods.']
    },
    B: {
      title: 'Scoring a personality profile',
      story: 'A trainee engineer rates ten descriptions of herself from 1 (disagree strongly) to 7 (agree strongly). “Outgoing and sociable” gets 6; “quiet and reserved” gets 3 — reversed, that is 8 − 3 = 5 — so her extraversion is (6 + 5)/2 = 5.5, high. Her openness averages 7 and 8 − 2 = 6 → 6.5; conscientiousness 5 and 8 − 2 = 6 → 5.5; agreeableness 6 and 8 − 2 = 6 → 6; neuroticism 3 and 8 − 5 = 3 → 3. On Eysenck’s map she is a stable extravert — “sanguine”. At 23 she is in Erikson’s stage of intimacy vs isolation, forming close relationships at work and outside it.',
      life: [['🧑‍💼', 'Job-fit questionnaires', 'Trait inventories.'], ['👥', 'Team roles', 'Personality mix.'], ['🧒', 'Toddler saying “me do it”', 'Autonomy stage.'], ['👯', 'Twins raised apart', 'Heritability.'], ['🎭', 'Theatre masks', 'Persona.']],
      tech: [['Big Five (OCEAN)', 'Traits', ''], ['8 − x', 'Reverse keying', ''], ['Eysenck E × N', 'Temperaments', ''], ['Erikson', '8 stages', ''], ['h² = 2(r_MZ − r_DZ)', 'Falconer', '']],
      map: [['Mixing desk', 'Personality', ''], ['Five sliders', 'Big Five', ''], ['Presets', 'Types', ''], ['Slider levels', 'Trait scores', '']],
      reality: 'Conscientiousness is the Big Five trait that best predicts job performance across occupations; traits are fairly stable after 30 but continue to mature (rising conscientiousness and agreeableness, falling neuroticism).'
    },
    C: {
      intro: 'From temperament to measured traits.',
      math: `<div class="formula">trait score = (direct + (8 − reversed)) / 2 &nbsp;&nbsp; on a 1–7 scale</div>
        <div class="formula">Falconer: h² = 2(r<sub>MZ</sub> − r<sub>DZ</sub>) &nbsp;·&nbsp; c² = r<sub>MZ</sub> − h² &nbsp;·&nbsp; e² = 1 − r<sub>MZ</sub></div>`,
      diagram: {
        w: 1100, h: 200, title: 'Personality: causes, descriptions, development', desc: 'Genes and environment shape temperament and traits; type and trait theories describe them; stage theories trace development; assessment measures them.',
        nodes: [['g', 10, 20, 170, 56, 'Genetics', 'h² ≈ 0.5', 'red'], ['e', 10, 124, 170, 56, 'Environment', 'family, culture', 'amber'], ['t', 260, 70, 190, 60, 'Types', 'temperaments, A/B', 'purple'], ['b', 500, 70, 190, 60, 'Traits', 'Big Five (OCEAN)', 'blue'], ['s', 740, 20, 170, 56, 'Stages', 'Freud, Erikson', 'slate'], ['a', 740, 124, 170, 56, 'Assessment', 'inventories, projective', 'green'], ['d', 950, 70, 140, 60, 'Development', 'strategies', 'green']],
        edges: [['g', 't', ''], ['e', 't', ''], ['t', 'b', 'measure'], ['b', 's', ''], ['b', 'a', ''], ['s', 'd', ''], ['a', 'd', '']]
      },
      legend: [['red', 'Nature'], ['amber', 'Nurture'], ['purple', 'Types'], ['blue', 'Traits'], ['green', 'Measure and develop']]
    },
    D: {
      intro: 'Place people on Eysenck’s map, score a Big Five questionnaire with reverse-keyed items, estimate heritability from twin correlations and move the age slider through Erikson’s eight stages.',
      whatif: 'Set the age to 45: which crisis and virtue apply?',
      reality: 'The ten items are a short illustrative inventory, not a validated test.'
    },
    E: [
      ['Definition', 'Persona; stable patterns.', 'What personality is.', 'Eysenck', '—', 'Concept', 'Factors.'],
      ['Factors', 'Genes, environment, culture, stage.', 'Causes.', 'Twin studies', 'Influences', 'Personality', 'Types.'],
      ['Type theories', 'Temperaments, Type A/B.', 'Categories.', 'Eysenck E × N', 'Traits', 'Type', 'Traits.'],
      ['Trait theories', 'Allport, Cattell, Big Five.', 'Measure.', 'Reverse keying', 'Answers', 'Scores', 'Stages.'],
      ['Stage theories', 'Freud, Erikson.', 'Development.', 'Virtues', 'Age', 'Crisis', 'Assessment.'],
      ['Assessment and development', 'Inventories, projective; strategies.', 'Grow.', 'Feedback', 'Profile', 'Plan', 'Done.']
    ],
    F: [
      { term: 'Personality', alias: ['personality', 'persona', 'definition of personality'], def: 'Unique, relatively stable patterns of thoughts, feelings and behaviour.', purpose: 'Explain consistent differences.', how: 'Types, traits, stages.', example: 'Eysenck’s definition.', related: 'Traits', deep: '<p>Latin persona = mask.</p>' },
      { term: 'Big Five', alias: ['big five', 'ocean', 'five-factor model', 'openness', 'conscientiousness', 'extraversion', 'agreeableness', 'neuroticism'], def: 'Openness, Conscientiousness, Extraversion, Agreeableness, Neuroticism.', purpose: 'Describe personality with five dimensions.', how: 'Questionnaires.', example: 'High C predicts job performance.', related: 'Trait theory', deep: '<p>Found across many cultures.</p>' },
      { term: 'Type theory', alias: ['type theory', 'four temperaments', 'sanguine', 'choleric', 'melancholic', 'phlegmatic', 'type a', 'type b'], def: 'Classifying people into categories.', purpose: 'Simple descriptions.', how: 'Eysenck’s E × N quadrants.', example: 'Stable extravert = sanguine.', related: 'Trait theory', deep: '<p>Types lose information about degree.</p>' },
      { term: 'Trait theory', alias: ['trait theory', 'allport', 'cattell', '16pf', 'eysenck'], def: 'Measuring how much of each stable characteristic a person has.', purpose: 'Quantify personality.', how: 'Factor analysis of descriptions.', example: 'Cattell’s 16 factors.', related: 'Big Five', deep: '<p>Allport: cardinal, central, secondary traits.</p>' },
      { term: 'Reverse-keyed item', alias: ['reverse keyed', 'reverse-keyed', 'reverse scoring', 'acquiescence'], def: 'An item where agreement lowers the trait score.', purpose: 'Reduce yes-saying bias.', how: 'Score 8 − x on a 1–7 scale.', example: '“Quiet and reserved” for extraversion.', related: 'Inventories', deep: '<p>Average with the direct item.</p>' },
      { term: 'Erikson’s psychosocial stages', alias: ['erikson', 'psychosocial stages', 'identity vs role confusion', 'generativity'], def: 'Eight lifespan crises, each giving a virtue.', purpose: 'Explain lifelong development.', how: 'Resolve each crisis.', example: 'Adolescence: identity vs role confusion.', related: 'Freud', deep: '<p>Social rather than sexual focus.</p>' },
      { term: 'Heritability', alias: ['heritability', 'twin studies', 'falconer', 'nature and nurture'], def: 'Share of trait variation due to genes.', purpose: 'Separate nature and nurture.', how: 'h² = 2(r_MZ − r_DZ).', example: '0.5 and 0.25 → h² = 0.5.', related: 'Factors', deep: '<p>Applies to populations, not individuals.</p>' }
    ],
    G: function () {
      const P = VCS.personality, s = P.bigFive(P.SAMPLE), fc = P.falconer(0.5, 0.25);
      return {
        intro: 'Scoring traits and stages.',
        steps: [
          ['Reverse-key', `<div class="calc">${P.ITEMS.map(([t, txt, r], k) => `${txt}: ${P.SAMPLE[k]}${r ? ` → 8 − ${P.SAMPLE[k]} = ${8 - P.SAMPLE[k]}` : ''}`).join('\n')}</div>`],
          ['Average per trait', `<div class="calc">${P.TRAITS.map(([n], k) => `${n} ${s[k]} (${P.level(s[k])})`).join(' · ')}</div>`],
          ['Temperament', `<div class="calc">${P.PEOPLE.map(([n, E, N]) => `${n}: E ${E}, N ${N} → ${P.temperament(E, N)}`).join('\n')}</div>`],
          ['Heritability', `<div class="calc">r_MZ = 0.5, r_DZ = 0.25 → h² = 2(0.25) = ${fc.h2} · c² = ${fc.c2} · e² = ${fc.e2}</div>`],
          ['Erikson', `<div class="calc">age 23 → ${P.ERIKSON[P.eriksonAt(23)][0]} (${P.ERIKSON[P.eriksonAt(23)][3]})</div>`]
        ],
        result: `<p>The sample profile is high in openness (${s[0]}), agreeableness (${s[3]}) and extraversion (${s[2]}), low-moderate in neuroticism (${s[4]}).</p>`,
        interpret: 'Reverse keying stops someone who agrees with everything from scoring high on every trait.',
        tryit: ['Age 50: Erikson stage?', `<div class="calc"><span class="hl">${P.ERIKSON[P.eriksonAt(50)][0]}</span> → ${P.ERIKSON[P.eriksonAt(50)][3]}</div>`],
        verify: { s, temps: P.PEOPLE.map(([, E, N]) => P.temperament(E, N)), fc, e23: P.eriksonAt(23), e50: P.eriksonAt(50), allSeven: P.bigFive(Array(10).fill(7)) }
      };
    },
    H: {
      tables: [
        { title: 'The Big Five', head: ['Trait', 'High scorers are…', 'Low scorers are…'], rows: VCS.personality.TRAITS },
        { title: 'Erikson’s eight stages', head: ['Crisis', 'From', 'To', 'Virtue'], rows: VCS.personality.ERIKSON.map(([c, a, b, v]) => [c, String(a), b > 100 ? 'death' : String(b), v]) }
      ],
      choose: { options: ['Self-report inventory', 'Projective test', 'Observation'], questions: [['Screen 200 job applicants quickly', [3, 0, 1], [1, 0, 0], 'Standardised.'], ['Explore unconscious themes in therapy', [0, 3, 1], [0, 1, 0], 'Rorschach, TAT.'], ['See how someone actually leads a team', [1, 0, 3], [0, 0, 1], 'Real behaviour.']] }
    },
    I: {
      adv: [['Measurable', 'Big Five inventories.'], ['Predictive', 'Job performance, health.'], ['Lifespan view', 'Erikson.'], ['Development possible', 'Characteristics can grow.']],
      dis: [['Types oversimplify', 'Lose degree.'], ['Self-report bias', 'Faking good.'], ['Projective unreliability', 'Interpretation varies.']],
      lim: [['Situations matter', 'Person–situation debate.'], ['Culture', 'Trait meanings vary.'], ['Heritability misread', 'Population statistic.']],
      apps: [['Recruitment', ''], ['Teams', ''], ['Counselling', ''], ['Leadership development', '']]
    },
    J: {
      defs: [['Personality', `The ${kw('unique and relatively stable')} patterns of thoughts, feelings and behaviour.`], ['Trait', `An ${kw('enduring disposition')} that distinguishes one person from another.`], ['Heritability', `The proportion of ${kw('trait variation due to genes')} in a population.`]],
      two: [['Origin of the word personality?', `<p>Latin ${kw('persona')} — a mask.</p>`], ['Name the Big Five.', `<p>${kw('Openness, Conscientiousness, Extraversion, Agreeableness, Neuroticism')}.</p>`], ['Erikson’s adolescent crisis?', `<p>${kw('Identity vs role confusion')}.</p>`]],
      five: [['Compare type and trait theories.', '<p>Categories vs dimensions; temperaments and Type A/B vs Allport, Cattell, Big Five.</p>'], ['Discuss factors affecting personality.', '<p>Genetics (h² ≈ 0.5), environment, socialisation, culture, experience, biology, choices, life stage.</p>']],
      ten: [['Explain how personality develops and how it can be measured and improved.', '<p>Factors, type/trait theories, Freud and Erikson stages, assessment methods, development strategies.</p>']],
      numerical: [['Responses 6 (direct) and 3 (reversed) on a 1–7 scale: trait score?', '<div class="calc">(6 + 5)/2 = <span class="hl">5.5</span></div>'], ['r_MZ = 0.6, r_DZ = 0.35: heritability?', '<div class="calc">2 × 0.25 = <span class="hl">0.5</span></div>']],
      marks: '<ul class="mb-0"><li>Definitions and factors: 3.</li><li>Theories: 4.</li><li>Development: 3.</li></ul>',
      keywords: ['persona', 'trait', 'type', 'temperament', 'Eysenck', 'Big Five', 'OCEAN', 'Cattell', 'Allport', 'Type A', 'Erikson', 'psychosocial', 'heritability', 'twin study', 'inventory', 'projective']
    },
    K: [
      { t: 'mcq', q: 'The word personality comes from the Latin persona, meaning…', o: ['A mask', 'A soul', 'A habit', 'A person’s name'], a: 0, why: 'Actors’ masks.', no: [null, 'That is psyche.', 'No.', 'No.'] },
      { t: 'mcq', q: 'Which is NOT one of the Big Five traits?', o: ['Intelligence', 'Openness', 'Agreeableness', 'Neuroticism'], a: 0, why: 'OCEAN.', no: [null, 'It is.', 'It is.', 'It is.'] },
      { t: 'num', q: 'On a 1–7 scale, a reverse-keyed item answered 2 counts as…', a: 6, tol: 0.01, why: '8 − 2.' },
      { t: 'tf', q: 'True or false: in Eysenck’s model a stable extravert corresponds to the sanguine temperament.', a: true, why: 'Quadrant.' },
      { t: 'fill', q: 'Erikson’s stage for young adults is intimacy vs ____.', a: ['isolation'], why: 'Stage 6.' },
      { t: 'order', q: 'Order the first four of Erikson’s stages.', o: ['Trust vs mistrust', 'Autonomy vs shame and doubt', 'Initiative vs guilt', 'Industry vs inferiority'], why: 'Infancy to school age.' },
      { t: 'num', q: 'Twin correlations r_MZ = 0.5, r_DZ = 0.3. Heritability by Falconer’s formula?', a: 0.4, tol: 0.001, why: '2 × 0.2.' },
      { t: 'match', q: 'Match.', o: [['Rorschach', 'Projective test'], ['16PF', 'Cattell'], ['Type A', 'Competitive, impatient'], ['Generativity', 'Middle adulthood']], why: 'Concepts.' },
      { t: 'mcq', q: 'Which trait best predicts job performance across occupations?', o: ['Conscientiousness', 'Openness', 'Extraversion', 'Agreeableness'], a: 0, why: 'Dependable, organised.', no: [null, 'Weaker.', 'Only in some jobs.', 'Weaker.'] },
      { t: 'scn', q: 'An inventory has only items where agreeing raises the score. What problem arises?', o: ['People who agree with everything score high on all traits', 'Scores are too low', 'It becomes projective', 'Nothing'], a: 0, why: 'Acquiescence bias.', no: [null, 'Opposite.', 'No.', 'It is biased.'] }
    ],
    L: { scenario: 'Explain what personality is, how it develops and how it can be measured.', model: '<p>“<b>Personality</b>, from the Latin <b>persona</b>, is the unique and relatively stable pattern of thoughts, feelings and behaviour. It is shaped by <b>genetics</b> — twin studies give <b>heritability</b> around 0.5 by h² = 2(r_MZ − r_DZ) — and by environment, socialisation, culture, experience and life stage. <b>Type theories</b> sort people into categories: the four <b>temperaments</b>, which Eysenck mapped onto extraversion and neuroticism, and <b>Type A/B</b>. <b>Trait theories</b> (Allport, Cattell’s 16PF) measure degrees, converging on the <b>Big Five</b> (OCEAN), scored with <b>reverse-keyed</b> items. <b>Erikson’s</b> eight psychosocial stages, from trust vs mistrust to integrity vs despair, trace lifelong development. Personality is assessed by <b>inventories</b>, <b>projective tests</b> and observation, and developed through self-awareness, communication, goals and feedback.”</p>', checklist: ['Persona', 'Definition', 'Factors', 'Heritability', 'Temperaments', 'Eysenck', 'Type A/B', 'Allport/Cattell', 'Big Five', 'Reverse keying', 'Erikson', 'Assessment', 'Development strategies'] },
    M: {
      myths: [['Personality is fixed at birth.', 'It develops across life.', ''], ['Heritability of 50% means half of your personality is genes.', 'It describes variation in a population.', ''], ['Introverts are shy.', 'Introversion is about stimulation, not fear.', ''], ['Projective tests are precise.', 'Low reliability.', ''], ['Types are as informative as traits.', 'Types discard degree.', '']],
      sheet: { def: 'Stable patterns that make each person distinctive.', flow: 'genes + environment → temperament → Big Five traits → Erikson stages → assess → develop', points: ['Persona = mask.', 'OCEAN.', 'Reverse: 8 − x.', 'h² = 2(r_MZ − r_DZ).', 'Erikson: 8 stages.'], keywords: ['trait', 'type', 'Big Five', 'Erikson', 'heritability'], formula: 'h² = 2(r_MZ − r_DZ)' }
    }
  });
})();
