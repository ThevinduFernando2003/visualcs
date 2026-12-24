/* VisualCS content — Markov chains: states, the Markov property, transition matrices, n-step probabilities (Chapman–Kolmogorov), state classification (accessible, communicating, recurrent, transient, absorbing, periodic, ergodic), steady-state distributions, mean first-passage and recurrence times, absorbing chains (fundamental matrix, expected steps, absorption probabilities), simulation, and the link to hidden Markov models and MDPs (sections A–M). Simulation: js/viz/markov-chains.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('markov-chains', {
    tagline: 'Where will a customer, a machine or the weather be next week? A <b>Markov chain</b> says the next state depends only on the current one, through a <b>transition matrix</b> P. Multiply by P to step forward in time. Solve πP = π for the <b>long-run shares</b>, and use the <b>fundamental matrix</b> to count the steps before a process ends.',
    A: {
      what: '<p>A <b>Markov chain</b> is a random process X<sub>0</sub>, X<sub>1</sub>, … on a set of <b>states</b> with the <b>Markov property</b>: P(X<sub>n+1</sub> = j | X<sub>n</sub> = i, history) = P(X<sub>n+1</sub> = j | X<sub>n</sub> = i) = p<sub>ij</sub>. The future depends on the past only through the present. The <b>transition matrix</b> P = [p<sub>ij</sub>] has non-negative entries and each <b>row sums to 1</b>.</p><ul><li><b>n-step probabilities</b>: P<sup>(n)</sup> = P<sup>n</sup>, by the Chapman–Kolmogorov equations. A distribution row vector evolves as p<sup>(n)</sup> = p<sup>(0)</sup>P<sup>n</sup>.</li><li><b>Classification</b>: j is <i>accessible</i> from i if p<sub>ij</sub><sup>(n)</sup> &gt; 0 for some n. States that are mutually accessible <i>communicate</i>. A chain is <i>irreducible</i> if all states communicate. A state is <i>recurrent</i> if a return is certain and <i>transient</i> otherwise. It is <i>absorbing</i> if p<sub>ii</sub> = 1. It is <i>periodic</i> if returns happen only at multiples of d &gt; 1. An irreducible, aperiodic, positive-recurrent chain is <b>ergodic</b>.</li><li><b>Steady state</b>: for an ergodic chain, P<sup>n</sup> converges to a matrix whose rows all equal π. π solves <b>πP = π, Σπ = 1</b>. π<sub>j</sub> is the long-run fraction of time in j.</li><li><b>Mean first-passage time</b> m<sub>ij</sub> = 1 + Σ<sub>k≠j</sub> p<sub>ik</sub> m<sub>kj</sub>, and the <b>mean recurrence time</b> is m<sub>jj</sub> = 1/π<sub>j</sub>.</li><li><b>Absorbing chains</b>: order the states as transient then absorbing, so P = [[Q, R], [0, I]]. The <b>fundamental matrix</b> N = (I − Q)<sup>−1</sup> gives the expected visits to each transient state. t = N·1 gives the expected steps before absorption, and B = NR gives the absorption probabilities.</li></ul><p>Markov chains underlie hidden Markov models (where the state is unobserved and emits symbols), Markov decision processes (where actions choose P), PageRank, queueing models and MCMC sampling.</p>',
      why: 'Many systems move between a few conditions with stable probabilities: brand loyalty, machine health, credit ratings, student progress, weather. Markov chains turn those transition probabilities into forecasts, long-run shares and expected durations.',
      problem: 'Predict future state probabilities, long-run behaviour and the time to reach or be absorbed into states, given one-step transition probabilities.',
      where: 'Market-share forecasting, credit-rating migration, machine maintenance, inventory and queues, student or patient flows, PageRank, speech and POS tagging (HMMs), MCMC.',
      happens: 'Define the states → estimate P from data (counts of i → j divided by counts of i) → step forward with pP → classify the states → solve πP = π, or compute N, t and B for absorbing chains → interpret.',
      model: '<b>Brand switching each month:</b> 80% of brand A buyers stay with A, 10% switch to B and 10% to C. Customers have no memory beyond what they bought last month. Applied month after month, the shares settle at 45% / 35% / 20% whatever they started at.',
      outcomes: ['State the Markov property and build a transition matrix.', 'Compute n-step probabilities and distributions.', 'Classify states (recurrent, transient, absorbing, periodic, ergodic).', 'Solve for the steady state and the mean recurrence times.', 'Use the fundamental matrix for absorbing chains.', 'Relate Markov chains to HMMs and MDPs.']
    },
    B: {
      title: 'Three brands fighting for customers',
      story: 'A market researcher tracks which of three soap brands households buy each month. Of brand A buyers, 80% buy A again, 10% switch to B and 10% to C. Brand B keeps 70%, and brand C keeps only 60%, losing 30% to B. Today the shares are 30%, 40% and 30%. Multiplying the share vector by the matrix gives next month: 35%, 40%, 25%. The month after gives 38.5%, 39%, 22.5%. Solving πP = π shows the market settles at 45%, 35% and 20% whatever the starting shares, so brand C must improve loyalty, not just advertise. A second study tracks students: Year 1 students repeat (15%), progress (75%) or drop out (10%). The fundamental matrix shows a new student stays 2.16 years on average and graduates with probability 0.78.',
      life: [['🧼', 'Brand switching', 'Market shares.'], ['🌦️', 'Tomorrow’s weather from today’s', 'Two-state chain.'], ['🎓', 'Students progressing or dropping out', 'Absorbing chain.'], ['🏦', 'Credit ratings moving between grades', 'Migration matrix.'], ['🌐', 'A random surfer clicking links', 'PageRank.']],
      tech: [['NumPy matrix_power / linalg.solve', 'n-step & steady state', ''], ['Excel MMULT / MINVERSE', 'Hand calculations', ''], ['hmmlearn, PyMC', 'HMMs, MCMC', ''], ['Markov reward models', 'Reliability', '']],
      map: [['Brands', 'States', ''], ['% switching', 'p_ij', ''], ['Shares next month', 'p⁽ⁿ⁺¹⁾ = p⁽ⁿ⁾P', ''], ['Long-run shares', 'π = πP', ''], ['Graduate / drop out', 'Absorbing states', '']],
      reality: 'Real behaviour can depend on more history, for example customers who have switched twice. You can sometimes restore the Markov property by enlarging the state, at the cost of a bigger matrix.'
    },
    C: {
      intro: 'Transition diagram, the evolution equation and the absorbing-chain formulas.',
      math: `<div class="formula">p<sub>ij</sub> = P(X<sub>n+1</sub> = j | X<sub>n</sub> = i), Σ<sub>j</sub> p<sub>ij</sub> = 1 &nbsp;·&nbsp; p<sup>(n)</sup> = p<sup>(0)</sup>P<sup>n</sup> &nbsp;·&nbsp; P<sup>(m+n)</sup> = P<sup>(m)</sup>P<sup>(n)</sup></div>
        <div class="formula">steady state: πP = π, Σπ<sub>j</sub> = 1 &nbsp;·&nbsp; m<sub>ij</sub> = 1 + Σ<sub>k≠j</sub> p<sub>ik</sub> m<sub>kj</sub> &nbsp;·&nbsp; m<sub>jj</sub> = 1/π<sub>j</sub></div>
        <div class="formula">absorbing: P = [[Q, R], [0, I]] &nbsp;·&nbsp; N = (I − Q)<sup>−1</sup> &nbsp;·&nbsp; t = N·1 &nbsp;·&nbsp; B = NR</div>`,
      diagram: {
        w: 1100, h: 220, title: 'Brand-switching chain', desc: 'Three states with self-loops (loyalty) and switching arcs.',
        nodes: [['A', 80, 80, 150, 60, 'Brand A', 'stays 0.8', 'blue'], ['B', 470, 80, 150, 60, 'Brand B', 'stays 0.7', 'green'], ['C', 860, 80, 150, 60, 'Brand C', 'stays 0.6', 'amber'], ['pi', 360, 170, 380, 44, 'π = (0.45, 0.35, 0.20)', 'long-run shares', 'purple']],
        edges: [['A', 'B', '0.1'], ['B', 'A', '0.2'], ['B', 'C', '0.1'], ['C', 'B', '0.3'], ['A', 'C', '0.1'], ['C', 'A', '0.1']]
      },
      legend: [['blue', 'State A'], ['green', 'State B'], ['amber', 'State C'], ['purple', 'Steady state']]
    },
    D: {
      intro: 'Watch a share vector flow through the brand-switching chain month by month and converge to the steady state from any start. Then simulate a single customer’s path and see the time-average match π. Finally follow students through an absorbing chain and read the expected years and graduation probabilities from the fundamental matrix.',
      whatif: 'Raise brand C’s loyalty with the slider: how much does its long-run share grow? Start the market with 100% in C. Does the steady state change?',
      reality: 'Transition probabilities are estimated from data and drift over time, for example when a competitor runs a campaign. Analysts re-estimate P regularly and check that rows still sum to 1.'
    },
    E: [
      ['States & transitions', 'Markov property.', 'Model.', 'rows sum to 1', 'Data counts', 'Matrix P', 'Evolve.'],
      ['n-step evolution', 'p⁽ⁿ⁾ = p⁽⁰⁾Pⁿ.', 'Forecast.', 'month 2: 38.5%', 'Start shares', 'Future shares', 'Long run.'],
      ['Steady state', 'πP = π.', 'Long-run shares.', '(0.45, 0.35, 0.20)', 'P', 'π', 'Simulation.'],
      ['Simulation & passage times', 'Time averages → π.', 'Ergodicity.', 'm_jj = 1/π_j', 'One path', 'Frequencies', 'Absorbing.'],
      ['Absorbing chains', 'N = (I − Q)⁻¹.', 'Duration & fate.', 't = 2.16 years', 'Q, R', 'N, t, B', 'Classify.'],
      ['Classification & links', 'Recurrent, transient, periodic.', 'Theory.', 'ergodic → unique π', 'Structure', 'Type of chain', 'HMM, MDP.']
    ],
    F: [
      { term: 'Markov property', alias: ['markov property', 'memoryless', 'markov chain', 'markov process', 'stochastic process', 'discrete-time markov chain'], def: 'The next state depends only on the current state, not on the earlier history.', purpose: 'Makes the process tractable.', how: 'P(X_{n+1} | X_n, …, X_0) = P(X_{n+1} | X_n).', example: 'Next month’s brand depends only on this month’s.', related: 'Hidden Markov models', deep: '<p>Higher-order chains can be converted to first-order chains on enlarged states (pairs of states).</p>' },
      { term: 'Transition matrix', alias: ['transition matrix', 'stochastic matrix', 'transition probability', 'transition diagram', 'p_ij'], def: 'Square matrix of one-step probabilities p_ij; rows sum to 1.', purpose: 'Encodes the chain.', how: 'Estimate p_ij = n_ij / n_i from data.', example: 'Brand A row (0.8, 0.1, 0.1).', related: 'Matrices', deep: '<p>The largest eigenvalue of a stochastic matrix is 1, and π is the corresponding left eigenvector.</p>' },
      { term: 'n-step probabilities', alias: ['n-step', 'chapman-kolmogorov', 'chapman kolmogorov', 'matrix power', 'state distribution'], def: 'P⁽ⁿ⁾ = Pⁿ gives probabilities n steps ahead; p⁽ⁿ⁾ = p⁽⁰⁾Pⁿ.', purpose: 'Forecast.', how: 'Repeated multiplication.', example: '(0.3, 0.4, 0.3) → (0.35, 0.40, 0.25) → (0.385, 0.39, 0.225).', related: 'Matrix multiplication', deep: '<p>Chapman–Kolmogorov: P^(m+n) = P^(m) P^(n).</p>' },
      { term: 'Steady-state distribution', alias: ['steady state', 'stationary distribution', 'equilibrium', 'limiting distribution', 'long-run probability', 'pi'], def: 'π with πP = π and Σπ = 1; long-run fraction of time in each state.', purpose: 'Long-term planning.', how: 'Solve the linear system, replacing one equation with Σπ = 1.', example: 'Brands (0.45, 0.35, 0.20); weather (4/7, 3/7).', related: 'Eigenvectors', deep: '<p>Exists uniquely for an ergodic chain; P^n → matrix with rows π.</p>' },
      { term: 'State classification', alias: ['recurrent', 'transient', 'absorbing state', 'periodic', 'aperiodic', 'ergodic', 'irreducible', 'communicate', 'accessible', 'closed set'], def: 'Types of state by reachability and return behaviour.', purpose: 'Decide which results apply.', how: 'Check reachability, return certainty and period.', example: '“Graduated” is absorbing; Year 1 is transient.', related: 'Graph theory', deep: '<p>In a finite chain, a closed communicating class is recurrent; others are transient.</p>' },
      { term: 'Absorbing chain', alias: ['absorbing chain', 'fundamental matrix', 'canonical form', 'absorption probability', 'expected steps to absorption', 'n = (i - q)^-1'], def: 'A chain with absorbing states reachable from every transient state.', purpose: 'Durations and outcomes.', how: 'N = (I − Q)⁻¹, t = N1, B = NR.', example: 'Student: 2.16 years expected, P(graduate) = 0.78.', related: 'Reliability', deep: '<p>N_ij is the expected number of visits to transient j starting from transient i.</p>' },
      { term: 'First-passage and recurrence time', alias: ['first passage time', 'mean first passage', 'recurrence time', 'return time', 'hitting time'], def: 'Expected number of steps to reach j from i (first time); recurrence time = return to j.', purpose: 'How long until…', how: 'm_ij = 1 + Σ_{k≠j} p_ik m_kj; m_jj = 1/π_j.', example: 'Weather: sunny → rainy takes 1/0.3 = 3.33 days on average.', related: 'Queues', deep: '<p>Solve one linear system per target state j.</p>' }
    ],
    G: function () {
      const A = VCS.aor, D = A.DATA, b = D.brand, hist = A.mcPower(b.P, b.p0, 2), pi = A.steady(b.P), w = A.steady(D.weather.P), fp = A.firstPassage(D.weather.P, 1), ab = A.absorbing(D.student.P, D.student.T, D.student.Ab), f = v => v.map(x => x.toFixed(3)).join(', ');
      return {
        intro: 'Brand-switching matrix P = [[0.8, 0.1, 0.1], [0.2, 0.7, 0.1], [0.1, 0.3, 0.6]] with today’s shares (0.3, 0.4, 0.3). Then the weather chain [[0.7, 0.3], [0.4, 0.6]] and a student-progress absorbing chain.',
        steps: [
          ['Month 1', `<div class="calc">A: 0.3·0.8 + 0.4·0.2 + 0.3·0.1 = 0.35 · B: 0.3·0.1 + 0.4·0.7 + 0.3·0.3 = 0.40 · C: 0.25<br>p⁽¹⁾ = (${f(hist[1])})</div>`],
          ['Month 2', `<div class="calc">p⁽²⁾ = p⁽¹⁾P = (${f(hist[2])})</div>`],
          ['Steady state', `<div class="calc">π_A = 0.8π_A + 0.2π_B + 0.1π_C · π_B = 0.1π_A + 0.7π_B + 0.3π_C · π_A + π_B + π_C = 1<br>π = (<span class="hl">${f(pi)}</span>)</div>`],
          ['Two-state weather', `<div class="calc">π_S = 0.4/(0.3 + 0.4) = 4/7 = ${w[0].toFixed(4)} · π_R = 3/7<br>sunny → rainy first passage m = 1/0.3 = ${fp[0].toFixed(3)} days · rainy recurrence 1/π_R = ${fp[1].toFixed(3)} days</div>`],
          ['Absorbing chain', `<div class="calc">Q = [[0.15, 0.75], [0, 0.10]], R = [[0, 0.10], [0.80, 0.10]]<br>N = (I − Q)⁻¹ = [[${f(ab.N[0])}], [${f(ab.N[1])}]]</div>`],
          ['Duration and fate', `<div class="calc">expected years from Year 1: t = ${ab.t[0].toFixed(3)} · from Year 2: ${ab.t[1].toFixed(3)}<br>B = NR: P(graduate | Year 1) = <span class="hl">${ab.B[0][0].toFixed(3)}</span>, P(drop out) = ${ab.B[0][1].toFixed(3)}</div>`]
        ],
        result: `<p>Shares move from (0.30, 0.40, 0.30) towards the steady state (${f(pi)}): brand A gains and C loses. A first-year student needs ${ab.t[0].toFixed(2)} years on average and graduates with probability ${ab.B[0][0].toFixed(3)}.</p>`,
        interpret: 'The steady state does not depend on the starting shares, only on loyalty and switching rates. To change long-run share a brand must change P, for example by improving retention. In the absorbing chain, reducing repeats shortens time to graduation, and reducing dropouts raises B.',
        tryit: ['Two-state chain p₁₂ = a, p₂₁ = b. Steady state?', '<div class="calc">π = (b/(a + b), a/(a + b))</div>'],
        verify: { p1: hist[1].map(v => +v.toFixed(4)), p2: hist[2].map(v => +v.toFixed(4)), pi: pi.map(v => +v.toFixed(4)), w: +w[0].toFixed(4), fp: fp.map(v => +v.toFixed(3)), t: ab.t.map(v => +v.toFixed(3)), B: +ab.B[0][0].toFixed(4) }
      };
    },
    H: {
      tables: [
        { title: 'State types', head: ['Type', 'Definition', 'Example'], rows: [['Absorbing', 'p_ii = 1', 'Graduated'], ['Transient', 'Return not certain', 'Year 1'], ['Recurrent', 'Return certain', 'Brand A in an irreducible chain'], ['Periodic (d > 1)', 'Returns only at multiples of d', 'Alternating 0 ↔ 1'], ['Ergodic', 'Irreducible, aperiodic, positive recurrent', 'Brand chain']] },
        { title: 'Which calculation?', head: ['Question', 'Tool'], rows: [['Shares after n periods', 'p⁽⁰⁾Pⁿ'], ['Long-run shares', 'πP = π, Σπ = 1'], ['Average time between visits', '1/π_j'], ['Time to first reach j', 'm_ij system'], ['Time until the process ends', 't = N1'], ['Probability of each ending', 'B = NR']] }
      ],
      choose: { options: ['Steady state', 'Fundamental matrix', 'n-step power'], questions: [['Expected market shares in 10 years for an ergodic market', [3, 0, 1], [1, 0, 0], 'Long run.'], ['Probability a loan ends in default rather than repayment', [0, 3, 0], [0, 1, 0], 'Absorbing.'], ['Distribution after exactly 3 months', [0, 0, 3], [0, 0, 1], 'Pⁿ.']] }
    },
    I: {
      adv: [['Simple, interpretable', 'A matrix of probabilities.'], ['Closed-form long-run results', 'π, N, t, B.'], ['Easy to estimate', 'Count transitions.'], ['Foundation for HMMs, MDPs, MCMC', 'Widely extended.']],
      dis: [['Memoryless assumption', 'May be unrealistic.'], ['Stationarity', 'P assumed constant over time.'], ['State explosion', 'Large state spaces.']],
      lim: [['Data needs', 'Many transitions per state.'], ['Discrete time', 'Continuous-time chains need rates.'], ['Periodic/reducible chains', 'No unique limit.']],
      apps: [['Marketing', ''], ['Finance', ''], ['Maintenance', ''], ['Web ranking', '']]
    },
    J: {
      defs: [['Markov property', `The future depends on the past only through the ${kw('present state')}.`], ['Steady state', `A distribution π with ${kw('πP = π')} giving ${kw('long-run proportions')}.`], ['Fundamental matrix', `${kw('N = (I − Q)⁻¹')}: expected visits to transient states before ${kw('absorption')}.`]],
      two: [['Why must each row of P sum to 1?', '<p>From state i the chain must go somewhere.</p>'], ['What is an ergodic chain?', '<p>Irreducible, aperiodic, positive recurrent: a unique steady state exists and is the limit.</p>'], ['Recurrence time from π?', '<p>m_jj = 1/π_j.</p>']],
      five: [['Find the steady state of the brand-switching matrix.', '<p>Solve πP = π with Σπ = 1 → (0.45, 0.35, 0.20).</p>'], ['Compute expected time to absorption and absorption probabilities for the student chain.', '<p>N = (I − Q)⁻¹, t = N1 = (2.157, 1.111), B = NR.</p>']],
      ten: [['Explain Markov chains: definition, matrix, n-step, classification, steady state, passage times and absorbing chains with examples.', '<p>Full answer.</p>']],
      numerical: [['Weather P = [[0.7, 0.3], [0.4, 0.6]]. π_sunny?', '<div class="calc">0.4/0.7 = <span class="hl">0.571</span></div>'], ['π_j = 0.2. Mean recurrence time?', '<div class="calc"><span class="hl">5</span> steps</div>'], ['Q = [0.5] (one transient state). Expected steps to absorption?', '<div class="calc">1/(1 − 0.5) = <span class="hl">2</span></div>']],
      marks: '<ul class="mb-0"><li>Matrix: 2.</li><li>n-step: 2.</li><li>Steady state: 3.</li><li>Absorbing / classification: 3.</li></ul>',
      keywords: ['Markov property', 'state', 'transition matrix', 'stochastic matrix', 'n-step', 'Chapman–Kolmogorov', 'accessible', 'communicate', 'irreducible', 'recurrent', 'transient', 'absorbing', 'periodic', 'ergodic', 'steady state', 'stationary distribution', 'first passage', 'recurrence time', 'fundamental matrix', 'absorption probability', 'HMM', 'MDP']
    },
    K: [
      { t: 'mcq', q: 'Each row of a transition matrix…', o: ['Sums to 1', 'Sums to 0', 'Has a 1 on the diagonal', 'Is identical'], a: 0, why: 'Probabilities from state i.', no: [null, 'No.', 'Only absorbing.', 'Only at the limit.'] },
      { t: 'num', q: 'Weather P = [[0.7, 0.3], [0.4, 0.6]]. Long-run probability of sunny (3 d.p.)?', a: 0.571, tol: 0.002, why: '0.4/(0.3 + 0.4).' },
      { t: 'tf', q: 'True or false: the steady state of an ergodic chain depends on the starting distribution.', a: false, why: 'Unique limit.' },
      { t: 'num', q: 'π_j = 0.25. Mean recurrence time of state j?', a: 4, tol: 0, why: '1/π_j.' },
      { t: 'mcq', q: 'For an absorbing chain, the expected number of steps before absorption is…', o: ['t = N·1 with N = (I − Q)⁻¹', 'πP = π', 'P^n', '1/p_ii'], a: 0, why: 'Fundamental matrix.', no: [null, 'Steady state.', 'n-step.', 'No.'] },
      { t: 'fill', q: 'A state with p_ii = 1 is called ____.', a: ['absorbing'], why: 'Absorbing.' },
      { t: 'mcq', q: 'p⁽⁰⁾ = (1, 0), P = [[0.7, 0.3], [0.4, 0.6]]. p⁽¹⁾?', o: ['(0.7, 0.3)', '(0.4, 0.6)', '(0.55, 0.45)', '(1, 0)'], a: 0, why: 'First row.', no: [null, 'Second row.', 'Average.', 'No change.'] },
      { t: 'match', q: 'Match the concept.', o: [['Transient', 'Return is not certain'], ['Periodic', 'Returns only at multiples of d > 1'], ['Irreducible', 'All states communicate'], ['Ergodic', 'Irreducible + aperiodic + positive recurrent']], why: 'Classification.' },
      { t: 'order', q: 'Order the steps to find the steady state.', o: ['Write πP = π as equations', 'Drop one redundant equation', 'Add Σπ = 1', 'Solve the linear system', 'Interpret π as long-run shares'], why: 'Procedure.' },
      { t: 'scn', q: 'A brand wants a higher long-run share. Which lever works?', o: ['Change transition probabilities (loyalty, win-back)', 'Change today’s share only', 'Change the number of months', 'Nothing can change π'], a: 0, why: 'π depends on P only.', no: [null, 'Washes out.', 'No.', 'No.'] },
      { t: 'tf', q: 'True or false: an HMM is a Markov chain whose states are hidden and emit observations.', a: true, why: 'Definition.' }
    ],
    L: { scenario: 'Explain Markov chains and solve a brand-switching problem.', model: '<p>“A Markov chain moves between <b>states</b> with the <b>Markov property</b>: the next state depends only on the current one, through a <b>transition matrix</b> whose rows sum to 1. Distributions evolve as p⁽ⁿ⁾ = p⁽⁰⁾Pⁿ, so shares of (0.3, 0.4, 0.3) become (0.35, 0.40, 0.25). For an <b>ergodic</b> chain the <b>steady state</b> solves πP = π with Σπ = 1. Here that is (0.45, 0.35, 0.20), independent of the start, and the recurrence time is 1/π<sub>j</sub>. For <b>absorbing</b> chains, N = (I − Q)⁻¹ gives expected visits, t = N1 the expected duration (2.16 years), and B = NR the absorption probabilities (graduate 0.78).”</p>', checklist: ['Markov property', 'Matrix', 'n-step', 'Steady state', 'Absorbing N, t, B', 'Classification'] },
    M: {
      myths: [['The steady state depends on where you start.', 'Not for ergodic chains.', ''], ['Columns of P sum to 1.', 'Rows do.', ''], ['Every chain converges.', 'Periodic or reducible chains may not.', ''], ['Markov means no randomness.', 'It is random, but memoryless.', ''], ['Absorbing states are rare.', 'Any process that ends has them.', '']],
      sheet: { def: 'Random process where the next state depends only on the current one.', flow: 'states → P → pPⁿ → classify → π or N, t, B', points: ['Rows sum to 1.', 'p⁽ⁿ⁾ = p⁽⁰⁾Pⁿ.', 'πP = π, Σπ = 1.', 'm_jj = 1/π_j.', 'N = (I − Q)⁻¹, t = N1, B = NR.', 'Ergodic → unique limit.'], keywords: ['transition', 'steady state', 'absorbing', 'ergodic'], formula: 'πP = π, Σπ = 1; N = (I − Q)⁻¹' }
    }
  });
})();
