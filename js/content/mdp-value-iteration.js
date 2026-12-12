/* VisualCS content — MDPs & Value Iteration (sections A–M). Simulation: js/viz/mdp-value-iteration.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  /* Worlds are written top row first. '.' normal (living reward), '#' wall, numbers = terminal reward, 'S' start. */
  function parseWorld(rows, living) {
    const H = rows.length, W = rows[0].length, cells = [];
    rows.forEach((r, y) => r.forEach((c, x) => {
      if (c === '#') cells.push({ x, y, wall: true });
      else if (c === '.' || c === 'S') cells.push({ x, y, r: living, start: c === 'S' });
      else cells.push({ x, y, r: +c, term: true });
    }));
    return { W, H, cells };
  }
  const DIRS = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] };
  const PERP = { N: ['E', 'W'], S: ['E', 'W'], E: ['N', 'S'], W: ['N', 'S'] };
  const ARROW = { N: '↑', E: '→', S: '↓', W: '←', stay: '•' };
  function actions(o) { return o.stay ? ['N', 'E', 'S', 'W', 'stay'] : ['N', 'E', 'S', 'W']; }
  /** Transition model: intended direction with probability p, each perpendicular with (1 − p)/2; bumping a wall or edge stays put. */
  function T(w, s, a, p) {
    if (a === 'stay') return [[s, 1]];
    const c = w.cells[s], move = d => { const nx = c.x + DIRS[d][0], ny = c.y + DIRS[d][1]; if (nx < 0 || ny < 0 || nx >= w.W || ny >= w.H) return s; const t = ny * w.W + nx; return w.cells[t].wall ? s : t; };
    const out = new Map();
    const add = (t, q) => { if (q > 0) out.set(t, (out.get(t) || 0) + q); };
    add(move(a), p); PERP[a].forEach(d => add(move(d), (1 - p) / 2));
    return [...out];
  }
  const qval = (w, U, s, a, o) => T(w, s, a, o.p).reduce((acc, [t, q]) => acc + q * U[t], 0);
  function greedy(w, U, o) {
    return w.cells.map((c, s) => {
      if (c.wall || c.term) return null;
      let best = null, bv = -Infinity;
      actions(o).forEach(a => { const v = qval(w, U, s, a, o); if (v > bv + 1e-12) { bv = v; best = a; } });
      return best;
    });
  }
  /** Value iteration with U(s) = R(s) + γ max_a Σ P(s′|s,a) U(s′). Stops when δ < ε(1 − γ)/γ (or δ < ε when γ = 1). */
  function valueIteration(w, o) {
    const n = w.cells.length, hist = [], deltas = [], pols = [];
    let U = new Array(n).fill(0);
    hist.push(U.slice()); pols.push(greedy(w, U, o));
    const tol = o.gamma < 1 ? o.eps * (1 - o.gamma) / o.gamma : o.eps;
    let polStable = null;
    for (let k = 1; k <= (o.max || 500); k++) {
      const V = U.map((u, s) => {
        const c = w.cells[s];
        if (c.wall) return 0;
        if (c.term) return c.r;
        return c.r + o.gamma * Math.max(...actions(o).map(a => qval(w, U, s, a, o)));
      });
      const d = Math.max(...V.map((v, s) => Math.abs(v - U[s])));
      U = V; hist.push(U.slice()); deltas.push(d); pols.push(greedy(w, U, o));
      if (polStable == null || pols[k].some((a, s) => a !== pols[k - 1][s])) polStable = k;
      if (d < tol) break;
    }
    // the policy first reached its final form at iteration polStable (counting the last change)
    const final = pols[pols.length - 1];
    let first = pols.length - 1;
    while (first > 0 && pols[first - 1].every((a, s) => a === final[s])) first--;
    return { hist, deltas, pols, U, policy: final, iters: hist.length - 1, policyIter: first, tol };
  }
  /** Solve U = R + γ P_π U exactly (Gaussian elimination). */
  function evaluate(w, pi, o) {
    const n = w.cells.length, A = [], b = [];
    for (let s = 0; s < n; s++) {
      const row = new Array(n).fill(0), c = w.cells[s];
      row[s] = 1;
      if (!c.wall && !c.term) T(w, s, pi[s], o.p).forEach(([t, q]) => { row[t] -= o.gamma * q; });
      A.push(row); b.push(c.wall ? 0 : c.r);
    }
    for (let i = 0; i < n; i++) {
      let piv = i; for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[piv][i])) piv = r;
      [A[i], A[piv]] = [A[piv], A[i]]; [b[i], b[piv]] = [b[piv], b[i]];
      if (Math.abs(A[i][i]) < 1e-12) continue;
      for (let r = 0; r < n; r++) { if (r === i) continue; const f = A[r][i] / A[i][i]; if (!f) continue; for (let c = i; c < n; c++) A[r][c] -= f * A[i][c]; b[r] -= f * b[i]; }
    }
    return b.map((v, i) => (Math.abs(A[i][i]) < 1e-12 ? -Infinity : v / A[i][i]));
  }
  function policyIteration(w, o) {
    let pi = w.cells.map(c => (c.wall || c.term ? null : 'N'));
    const rounds = [];
    for (let k = 0; k < 50; k++) {
      // with γ = 1 a policy that never reaches an exit has no finite value; evaluate it with γ just below 1 instead
      let U = evaluate(w, pi, o), approx = false;
      if (U.some(v => !isFinite(v) || Math.abs(v) > 1e6)) { U = evaluate(w, pi, { ...o, gamma: Math.min(o.gamma, 0.999) }); approx = true; }
      const npi = w.cells.map((c, s) => {
        if (c.wall || c.term) return null;
        let best = pi[s], bv = qval(w, U, s, pi[s], o);
        actions(o).forEach(a => { const v = qval(w, U, s, a, o); if (v > bv + 1e-9) { bv = v; best = a; } });
        return best;
      });
      const changed = npi.filter((a, s) => a !== pi[s]).length;
      rounds.push({ pi: pi.slice(), U, changed, approx });
      if (!changed) break;
      pi = npi;
    }
    return { rounds, policy: pi, U: rounds[rounds.length - 1].U };
  }
  const presets = {
    classic: { name: 'Classic 4 × 3', rows: [['.', '.', '.', '1'], ['.', '#', '.', '-1'], ['S', '.', '.', '.']], o: { gamma: 1, p: 0.8, living: -0.04, stay: false, eps: 0.001 }, note: 'The textbook grid: +1 and −1 exits, a wall, and a small cost per step.' },
    small: { name: 'Small 3 × 2 with “stay”', rows: [['.', '.', '1'], ['S', '-1', '.']], o: { gamma: 0.9, p: 0.9, living: -0.1, stay: true, eps: 0.01 }, note: 'Two rows of three cells; actions N, E, S, W succeed with p and slip sideways otherwise; “stay” always succeeds.' },
    cliff: { name: 'Cliff walk', rows: [['.', '.', '.', '.', '.'], ['.', '.', '.', '.', '.'], ['S', '-10', '-10', '-10', '10']], o: { gamma: 0.9, p: 0.8, living: -0.1, stay: false, eps: 0.001 }, note: 'Walking along the cliff edge is shortest, but a slip is disastrous.' }
  };
  VCS.mdp = { parseWorld, T, qval, greedy, valueIteration, evaluate, policyIteration, presets, ARROW, actions };

  VCS.defineTopic('mdp-value-iteration', {
    tagline: 'When actions do not always do what you intend, you need a <b>policy</b> — the best action from every state — not a single plan. The <b>Bellman equation</b> links each state’s value to its neighbours’, and value iteration solves it by repeated sweeps.',
    A: {
      what: 'A Markov decision process (MDP) is a model of sequential decision-making under uncertainty: states S, actions A, a transition model P(s′ | s, a), a reward R(s) and a discount factor γ. Its solution is a policy π(s) that maximises expected discounted reward. Value iteration computes the optimal utilities U*(s) by repeatedly applying the Bellman update until they converge, then reads off π*.',
      why: 'Real actions are noisy (wheels slip, packets drop, markets move). Planning only for the intended outcome fails; an MDP accounts for every outcome and its probability, and its policy says what to do wherever you end up.',
      problem: 'Choosing actions to maximise long-run reward when outcomes are stochastic but the current state is fully observed.',
      where: 'Robot navigation, inventory and maintenance planning, game AI, resource allocation, and as the foundation of reinforcement learning (Q-learning, policy gradients) when P and R are unknown.',
      happens: 'Initialise U₀(s) = 0 → for every state compute R(s) + γ max over actions of the expected next utility → repeat with the new utilities → stop when the largest change δ falls below ε(1 − γ)/γ → policy π(s) = argmax_a Σ P(s′|s,a) U(s′).',
      model: '<b>A heat map that spreads:</b> rewards start at the exits; each sweep lets their influence flow one step further back through the grid, weighted by how reliably each action gets there and shrunk by γ.',
      outcomes: ['Define an MDP and the Markov property.', 'Write and explain the Bellman equation.', 'Perform value-iteration updates by hand and extract the greedy policy.', 'Explain the roles of γ, noise and living reward.', 'Compare value iteration with policy iteration and relate MDPs to reinforcement learning.']
    },
    B: {
      title: 'Crossing an icy car park',
      story: 'You want to reach the warm café across an icy car park. Each step you try to take might slip sideways. Next to the shortest route there is a deep puddle. A plan (“straight ahead, eight steps”) is useless once you slip; what you need is advice for <i>every</i> spot you might end up on. Imagine asking at every square: “if I stand here, how good is my future?” Squares next to the café are very good; squares beside the puddle are worse, because a slip lands you in it. Answer that question repeatedly using your neighbours’ answers and the numbers settle — then just step toward the best-valued neighbour.',
      life: [['🧊', 'Slipping', 'Stochastic transition model.'], ['☕', 'Café', 'Positive terminal reward.'], ['💧', 'Puddle', 'Negative terminal reward.'], ['🥶', 'Cold every second', 'Living reward (cost per step).'], ['🗺️', 'Advice for every square', 'Policy π(s).']],
      tech: [['U(s)', 'Utility / value', 'Expected discounted reward from s.'], ['γ', 'Discount', 'How much the future counts.'], ['P(s′|s,a)', 'Transition model', 'e.g. 0.8 intended, 0.1 each side.'], ['Bellman update', 'One sweep', 'Propagates values.'], ['π*', 'Optimal policy', 'Greedy w.r.t. U*.']],
      map: [['Advice changes when ice gets worse', 'Noise slider', 'Policy avoids edges.'], ['Café closing soon', 'Lower γ', 'Prefer short, risky routes.'], ['Freezing cold', 'More negative living reward', 'Risk the puddle to finish faster.']],
      reality: 'When P and R are unknown the agent must learn from experience — that is reinforcement learning, which estimates the same Bellman quantities from samples.'
    },
    C: {
      intro: 'Value iteration repeatedly applies the Bellman update to every state.',
      math: `<div class="formula">U(s) = R(s) + γ · max<sub>a</sub> Σ<sub>s′</sub> P(s′ | s, a) · U(s′)</div>
        <div class="formula" style="font-size:1rem">Q(s, a) = Σ P(s′|s,a) U(s′) &nbsp;&nbsp; π*(s) = argmax<sub>a</sub> Q(s, a) &nbsp;&nbsp; stop when ‖U<sub>k+1</sub> − U<sub>k</sub>‖<sub>∞</sub> &lt; ε(1 − γ)/γ</div>`,
      diagram: {
        w: 1100, h: 240, title: 'Value iteration loop', desc: 'Starting from zero utilities, every state is updated with the Bellman equation using the previous utilities. The largest change is compared with the stopping threshold; while it is too large the sweep repeats. Afterwards the policy picks the action with the best expected next utility in each state.',
        nodes: [['mdp', 20, 90, 160, 64, 'MDP', 'S, A, P, R, γ', 'slate'], ['init', 220, 90, 150, 64, 'U₀ = 0', 'all states', 'blue'], ['bell', 410, 90, 200, 64, 'Bellman sweep', 'R + γ max Σ P U', 'purple'], ['chk', 650, 90, 170, 64, 'Converged?', 'δ < ε(1 − γ)/γ', 'amber'], ['pol', 870, 90, 200, 64, 'Extract policy', 'argmax expected U', 'green']],
        edges: [['mdp', 'init', ''], ['init', 'bell', ''], ['bell', 'chk', ''], ['chk', 'bell', 'no', { via: [[735, 40], [510, 40]] }], ['chk', 'pol', 'yes']]
      },
      legend: [['purple', 'Each sweep pushes value one step further'], ['amber', 'Error bound guarantees near-optimal U']]
    },
    D: {
      intro: 'Step through the iterations: each cell shows its current utility and an arrow for the greedy action. <b>Click a cell</b> to see its full Bellman backup — the expected value of every action and which one wins. Adjust γ, the success probability and the living reward and watch the policy change. Switch to <b>policy iteration</b> to see whole-policy evaluate/improve rounds.',
      whatif: 'On <b>Cliff walk</b>, set success to 1.0: the policy hugs the cliff (shortest). Lower it to 0.7 and the policy moves away from the edge. In the classic grid, make the living reward −2: staying alive hurts so much that the agent dives into the −1 exit.',
      reality: 'Utilities follow U(s) = R(s) + γ max Σ P U, with terminal utilities fixed at their reward. Moves that hit a wall or the edge leave the agent in place. Policy iteration solves its linear evaluation step exactly.'
    },
    E: [
      ['Define the MDP', 'States, actions, P(s′|s,a), R(s), γ, terminals.', 'The model the algorithm solves.', 'Designer', 'Problem', 'MDP', 'Initialise.'],
      ['Initialise', 'U₀(s) = 0 for all non-terminal states (terminals = their reward).', 'Any start converges; zero is standard.', 'Algorithm', 'MDP', 'U₀', 'Sweep.'],
      ['Bellman update', 'For every state: U_{k+1}(s) = R(s) + γ max_a Σ P(s′|s,a) U_k(s′).', 'Each sweep adds one more step of look-ahead.', 'Algorithm', 'U_k', 'U_{k+1}', 'Check.'],
      ['Convergence test', 'δ = max |U_{k+1} − U_k|. Stop when δ < ε(1 − γ)/γ.', 'Guarantees ‖U − U*‖ < ε.', 'Algorithm', 'δ', 'Stop or repeat', 'Extract.'],
      ['Extract the policy', 'π(s) = argmax_a Σ P(s′|s,a) U(s′).', 'The policy often settles before the values do.', 'Algorithm', 'U', 'π', 'Act.'],
      ['Act / compare', 'Follow π; policy iteration instead alternates exact evaluation and greedy improvement.', 'Policy iteration converges in few rounds.', 'Agent', 'π', 'Behaviour', 'Done.']
    ],
    F: [
      { term: 'Markov decision process', alias: ['mdp', 'markov decision process', 'markov property', 'state', 'action'], def: '(S, A, P, R, γ): states, actions, transition probabilities, rewards, discount.', purpose: 'Model decisions under uncertainty.', how: 'Markov: next state depends only on the current state and action.', example: '4 × 3 grid with 0.8/0.1/0.1 moves.', related: 'Policy', deep: '<p>Fully observable; the partially observable case is a POMDP.</p>' },
      { term: 'Transition model', alias: ['transition model', 'p(s′|s,a)', 'stochastic', 'noise', 'slip'], def: 'P(s′ | s, a): probability of reaching s′ from s with action a.', purpose: 'Captures uncertainty.', how: 'Rows sum to 1.', example: 'Intended 0.8, each perpendicular 0.1.', related: 'Bellman equation', deep: '<p>Bumping into walls keeps the agent in place.</p>' },
      { term: 'Reward and discount', alias: ['reward', 'living reward', 'discount factor', 'gamma', 'γ', 'return'], def: 'R(s) is received in s; γ ∈ [0, 1] weights future rewards.', purpose: 'Define what “good” means.', how: 'Return = Σ γᵗ R(s_t).', example: 'γ = 0 → only immediate reward matters.', related: 'Utility', deep: '<p>γ < 1 guarantees convergence and finite utilities even without terminals.</p>' },
      { term: 'Utility (value function)', alias: ['utility', 'value function', 'u(s)', 'v(s)', 'q value', 'q(s,a)'], def: 'U(s): expected discounted return from s under the optimal policy.', purpose: 'Ranks states.', how: 'Solve Bellman equations.', example: 'U(1,1) ≈ 0.705 in the classic grid.', related: 'Bellman', deep: '<p>Q(s, a) is the value of taking a first, then acting optimally.</p>' },
      { term: 'Bellman equation', alias: ['bellman', 'bellman equation', 'bellman update', 'backup'], def: 'U(s) = R(s) + γ max_a Σ P(s′|s,a) U(s′).', purpose: 'Recursive definition of optimal value.', how: 'One equation per state, non-linear because of max.', example: 'Click a cell in the simulation.', related: 'Value iteration', deep: '<p>The update is a contraction by γ, so it has a unique fixed point.</p>' },
      { term: 'Value iteration', alias: ['value iteration', 'convergence', 'epsilon', 'δ'], def: 'Repeatedly apply Bellman updates until changes are tiny.', purpose: 'Compute U*.', how: 'Stop when δ < ε(1 − γ)/γ.', example: 'Simulation.', related: 'Policy iteration', deep: '<p>Error shrinks by a factor γ each sweep.</p>' },
      { term: 'Policy', alias: ['policy', 'π', 'optimal policy', 'greedy policy'], def: 'A mapping from states to actions.', purpose: 'What to do anywhere.', how: 'Greedy with respect to U.', example: 'Arrows in the grid.', related: 'Policy iteration', deep: '<p>The greedy policy is often optimal long before U converges.</p>' },
      { term: 'Policy iteration', alias: ['policy iteration', 'policy evaluation', 'policy improvement'], def: 'Alternate exact evaluation of π and greedy improvement until π stops changing.', purpose: 'Converges in few rounds.', how: 'Evaluation solves a linear system.', example: 'Simulation mode.', related: 'Value iteration', deep: '<p>Modified policy iteration does a few sweeps instead of an exact solve.</p>' }
    ],
    G: function () {
      const M = VCS.mdp, P = presets.classic, w = parseWorld(P.rows, P.o.living), R = valueIteration(w, P.o);
      const f = x => VCS.fmt(x, 4), U1 = R.hist[1], U2 = R.hist[2];
      const c = 2; // cell left of +1 in the top row: index 2
      const q = a => M.qval(w, U1, c, a, P.o);
      return {
        intro: 'Classic 4 × 3 world: γ = 1, moves succeed with 0.8 and slip sideways with 0.1 each, living reward −0.04, exits +1 and −1. Track the cell just left of +1.',
        steps: [
          ['Iteration 1 (from U₀ = 0)', `<div class="calc">every non-terminal: U₁ = −0.04 + 1 · max(0) = −0.04\nterminals keep +1 and −1</div>`],
          ['Iteration 2 at the cell left of +1', `<div class="calc">East:  0.8·U(+1) + 0.1·U(up: edge, stays here) + 0.1·U(down)\n     = 0.8·1 + 0.1·(−0.04) + 0.1·(−0.04) = ${f(q('E'))}\nNorth: ${f(q('N'))}   South: ${f(q('S'))}   West: ${f(q('W'))}\nU₂ = −0.04 + ${f(q('E'))} = <span class="hl">${f(U2[c])}</span></div>`],
          ['Keep sweeping', `<div class="calc">δ per iteration: ${R.deltas.slice(0, 6).map(x => VCS.fmt(x, 3)).join(', ')} …\nstopped after ${R.iters} iterations (δ < ${P.o.eps})</div>`],
          ['Converged utilities', `<div class="calc">${[0, 1, 2].map(y => [0, 1, 2, 3].map(x => { const s = y * 4 + x; return w.cells[s].wall ? ' wall ' : f(R.U[s]).padStart(7); }).join(' ')).join('\n')}</div>`],
          ['Policy', `<div class="calc">${[0, 1, 2].map(y => [0, 1, 2, 3].map(x => { const s = y * 4 + x; return w.cells[s].wall ? '■' : w.cells[s].term ? (w.cells[s].r > 0 ? '+' : '−') : M.ARROW[R.policy[s]]; }).join(' ')).join('\n')}\npolicy final from iteration ${R.policyIter}</div>`]
        ],
        result: `<p>The start cell (bottom-left) has utility <b>${f(R.U[8])}</b>. The policy goes up and around the top, and the cell beside −1 points <b>away</b> (${M.ARROW[R.policy[6]]}) — a 10% slip into −1 is not worth the shortcut.</p>`,
        interpret: 'The values encode both distance to +1 and risk of slipping into −1. The policy stopped changing well before the utilities converged, which is why policy iteration needs so few rounds.',
        tryit: ['With γ = 0, what is U for any non-terminal state?', '<p>U = R(s) = −0.04: future rewards are ignored entirely, so every action looks equal.</p>']
      };
    },
    H: {
      tables: [{ title: 'Value iteration vs policy iteration', head: ['', 'Value iteration', 'Policy iteration'], rows: [['Per round', 'One Bellman sweep (cheap)', 'Solve a linear system + improve (expensive)'], ['Rounds', 'Many', 'Few'], ['Stops when', 'δ < ε(1 − γ)/γ', 'Policy unchanged'], ['Result', 'ε-optimal U, greedy π', 'Exactly optimal π']] },
        { title: 'Effect of parameters', head: ['Change', 'Effect on the policy'], rows: [['γ → 0', 'Short-sighted; immediate reward dominates'], ['γ → 1', 'Far-sighted; may take long safe routes'], ['More noise', 'Avoids cells next to bad exits'], ['Very negative living reward', 'Rushes to any exit, even −1'], ['Positive living reward', 'Avoids exits entirely']] }],
      choose: { options: ['Value iteration', 'Policy iteration', 'Reinforcement learning'], questions: [['Are P and R known?', [3, 3, 0], [0, 0, 3], 'Otherwise learn from experience.'], ['Is the state space small enough to solve linear systems?', [1, 3, 0], [0, 0, 0], 'Policy iteration solves |S| × |S|.'], ['Do you need a quick approximate answer?', [3, 1, 1], [0, 0, 0], 'Stop early.']] }
    },
    I: {
      adv: [['Handles uncertainty', 'Plans for every outcome.'], ['Optimality', 'Converges to U*.'], ['Simple', 'A few lines of code.'], ['Foundation of RL', 'Same Bellman equation.']],
      dis: [['Needs the model', 'P and R must be known.'], ['State enumeration', 'Curse of dimensionality.'], ['Full observability', 'Else POMDP.']],
      lim: [['Large spaces', 'Need approximation.'], ['Continuous states', 'Discretise or use function approximation.'], ['γ = 1 without terminals', 'May not converge.']],
      apps: [['Robotics', 'Noisy navigation.'], ['Operations', 'Inventory, maintenance.'], ['Games', 'Stochastic games.'], ['RL', 'Q-learning, DQN.']]
    },
    J: {
      defs: [['Markov property', `The future depends only on the ${kw('current state and action')}.`], ['Bellman equation', `${kw('U(s) = R(s) + γ max Σ P U(s′)')}.`], ['Policy', `A mapping ${kw('state → action')}.`]],
      two: [['Effect of γ = 0?', `<p>Only ${kw('immediate reward')} counts.</p>`], ['Why can’t the Bellman equations be solved as a linear system?', `<p>The ${kw('max')} makes them non-linear; iterate instead.</p>`], ['When does value iteration stop?', `<p>When ${kw('δ < ε(1 − γ)/γ')}.</p>`]],
      five: [['Do two iterations of value iteration on the classic grid for the cell left of +1.', '<p>Section G: U₁ = −0.04; U₂ = 0.752.</p>'], ['Compare value and policy iteration.', '<p>Table in Section H.</p>']],
      ten: [['Explain MDPs and value iteration with a grid-world example, including convergence and policy extraction, and discuss parameters.', '<p>Definition, Markov property → transition and reward → utility and Bellman equation → value iteration algorithm and convergence bound → worked iterations → policy extraction → effect of γ/noise/living reward → policy iteration → RL link.</p>']],
      numerical: [['γ = 0.9, ε = 0.01: stopping threshold?', '<div class="calc">0.01 × 0.1 / 0.9 = <span class="hl">0.00111</span></div>'], ['Q for East: 0.8 × 1 + 0.1 × 0.5 + 0.1 × 0.2?', '<div class="calc">0.8 + 0.05 + 0.02 = <span class="hl">0.87</span></div>']],
      marks: '<ul class="mb-0"><li>MDP definition: 2.</li><li>Bellman update per cell: 4.</li><li>Table of values: 2.</li><li>Policy: 2.</li></ul>',
      keywords: ['MDP', 'Markov property', 'transition model', 'reward', 'discount', 'utility', 'Bellman equation', 'value iteration', 'policy', 'policy iteration', 'convergence', 'epsilon']
    },
    K: [
      { t: 'mcq', q: 'Which component gives the probability of reaching s′ from s with action a?', o: ['Reward', 'Policy', 'Transition model', 'Discount'], a: 2, why: 'P(s′|s,a).', no: ['R(s).', 'π(s).', null, 'γ.'] },
      { t: 'fill', q: 'U(s) = R(s) + γ · max_a Σ P(s′|s,a) · ____.', a: ['U(s′)', 'u(s′)', "U(s')"], why: 'Bellman equation.' },
      { t: 'tf', q: 'True or false: with γ = 0 the agent only cares about the immediate reward.', a: true, why: 'Future terms vanish.' },
      { t: 'num', q: 'γ = 0.9 and ε = 0.01. Value iteration stops when δ is below? (4 d.p.)', a: 0.0011, tol: 0.0001, why: 'ε(1 − γ)/γ.' },
      { t: 'num', q: 'Q(East) = 0.8·1 + 0.1·(−0.04) + 0.1·(−0.04)?', a: 0.792, tol: 0.0005, why: '0.8 − 0.008.' },
      { t: 'mcq', q: 'Raising the slip probability near a −1 exit tends to make the policy…', o: ['Go straight past it', 'Move away from the risky edge', 'Stay forever', 'Ignore rewards'], a: 1, why: 'A slip into −1 becomes more likely.', no: ['Riskier.', null, 'No.', 'No.'] },
      { t: 'scn', q: 'Rewards and transitions are unknown; the agent can only try actions. Which approach?', o: ['Value iteration', 'Policy iteration', 'Reinforcement learning', 'A*'], a: 2, why: 'Learn from samples.', no: ['Needs P.', 'Needs P.', null, 'Deterministic search.'] },
      { t: 'order', q: 'Order value iteration.', o: ['Initialise U to 0', 'Apply the Bellman update to every state', 'Compute δ', 'Repeat until δ is small', 'Extract the greedy policy'], why: 'Algorithm.' },
      { t: 'match', q: 'Match symbol and meaning.', o: [['γ', 'discount factor'], ['π(s)', 'action chosen in s'], ['U(s)', 'expected discounted return'], ['R(s)', 'reward in s']], why: 'Definitions.' },
      { t: 'tf', q: 'True or false: the greedy policy can become optimal before the utilities fully converge.', a: true, why: 'Often happens.' },
      { t: 'mcq', q: 'Policy iteration stops when…', o: ['δ < ε', 'The policy does not change', 'All utilities are 0', 'γ = 1'], a: 1, why: 'Improvement step changes nothing.', no: ['Value iteration.', null, 'No.', 'No.'] }
    ],
    L: { scenario: 'A friend asks how a robot on a slippery floor decides where to go when it cannot be sure its steps will work.', model: '<p>“We give every square a <b>value</b>: how much reward the robot can expect from there if it plays well. A square’s value is its own reward plus a discounted <b>average</b> over where each action might land — 80% where you aimed, 10% to each side — taking the best action. That is the <b>Bellman equation</b>. We start with all zeros and apply it to every square again and again; good news from the goal spreads backwards one step per sweep until the numbers stop changing. Then the robot just picks, in each square, the action with the best expected next value — a <b>policy</b>. Because it averages over slips, it naturally keeps away from dangerous edges.”</p>', checklist: ['States, actions, rewards', 'Stochastic transitions', 'Bellman equation', 'Repeated sweeps', 'Convergence', 'Policy extraction'] },
    M: {
      myths: [['MDPs output a fixed action sequence.', 'They output a policy for every state.', ''], ['γ only affects speed.', 'It changes which policy is optimal.', ''], ['Value iteration needs the exact solution to stop.', 'The ε(1 − γ)/γ bound gives a guarantee.', ''], ['The highest-reward neighbour is always best.', 'Expected value includes slips.', ''], ['MDP = reinforcement learning.', 'RL solves MDPs without knowing P and R.', '']],
      sheet: { def: 'MDP (S, A, P, R, γ); value iteration applies U ← R + γ max Σ P U until δ < ε(1 − γ)/γ; π = argmax.', flow: 'U₀ = 0 → Bellman sweep → δ → repeat → greedy π', points: ['Markov property.', 'Transition noise → risk-aware policies.', 'γ trades now vs later.', 'Policy often converges first.', 'Policy iteration: evaluate + improve.'], keywords: ['MDP', 'Bellman', 'utility', 'policy', 'discount'], formula: 'U(s) = R(s) + γ max_a Σ P(s′|s,a) U(s′)' }
    }
  });
})();
