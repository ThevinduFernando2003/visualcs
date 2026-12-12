/* VisualCS content — Automated Planning with STRIPS & PDDL (sections A–M). Simulation: js/viz/ai-planning.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  /* ---- A small PDDL reader: STRIPS with typing and negative preconditions ---- */
  function sexp(text) {
    const toks = text.replace(/;[^\n]*/g, '').replace(/\(/g, ' ( ').replace(/\)/g, ' ) ').split(/\s+/).filter(Boolean).map(t => t.toLowerCase());
    let i = 0;
    const rd = () => {
      if (i >= toks.length) throw new Error('unexpected end of file — a closing ) is missing');
      const t = toks[i++];
      if (t === ')') throw new Error('unexpected )');
      if (t !== '(') return t;
      const l = [];
      while (toks[i] !== ')') { if (i >= toks.length) throw new Error('a closing ) is missing'); l.push(rd()); }
      i++; return l;
    };
    const r = rd();
    if (i < toks.length) throw new Error('extra text after the closing )');
    return r;
  }
  function typed(list) {
    const out = []; let pend = [];
    for (let i = 0; i < list.length; i++) {
      if (list[i] === '-') { const ty = list[++i]; pend.forEach(n => out.push({ name: n, type: ty })); pend = []; }
      else pend.push(list[i]);
    }
    pend.forEach(n => out.push({ name: n, type: 'object' }));
    return out;
  }
  function literals(e, where) {
    if (!Array.isArray(e)) throw new Error(`${where}: expected a list`);
    if (!e.length) return [];
    if (e[0] === 'and') return e.slice(1).flatMap(x => literals(x, where));
    if (e[0] === 'not') { if (!Array.isArray(e[1])) throw new Error(`${where}: (not …) needs an atom`); return [{ neg: true, atom: e[1] }]; }
    if (['or', 'forall', 'exists', 'when', 'imply'].includes(e[0])) throw new Error(`${where}: “${e[0]}” is beyond STRIPS — this planner supports and / not only`);
    return [{ neg: false, atom: e }];
  }
  const sec = (root, key) => root.filter(x => Array.isArray(x) && x[0] === key);
  function parseDomain(text) {
    const r = sexp(text);
    if (r[0] !== 'define' || !Array.isArray(r[1]) || r[1][0] !== 'domain') throw new Error('domain file must start with (define (domain NAME) …)');
    const types = {};
    sec(r, ':types').forEach(t => typed(t.slice(1)).forEach(x => { types[x.name] = x.type; }));
    const preds = {};
    sec(r, ':predicates').forEach(p => p.slice(1).forEach(a => { preds[a[0]] = typed(a.slice(1)); }));
    const constants = sec(r, ':constants').flatMap(c => typed(c.slice(1)));
    const actions = sec(r, ':action').map(a => {
      const o = { name: a[1] };
      for (let i = 2; i < a.length; i += 2) o[a[i]] = a[i + 1];
      const params = typed(o[':parameters'] || []);
      const pre = literals(o[':precondition'] || [], `action ${a[1]} precondition`), eff = literals(o[':effect'] || [], `action ${a[1]} effect`);
      [...pre, ...eff].forEach(l => { if (!preds[l.atom[0]]) throw new Error(`action ${a[1]} uses undeclared predicate “${l.atom[0]}”`); l.atom.slice(1).forEach(v => { if (v.startsWith('?') && !params.some(p => p.name === v)) throw new Error(`action ${a[1]}: ${v} is not a parameter`); }); });
      return { name: a[1], params, pre, eff };
    });
    if (!actions.length) throw new Error('the domain has no actions');
    return { name: r[1][1], types, preds, actions, constants };
  }
  function parseProblem(text) {
    const r = sexp(text);
    if (r[0] !== 'define' || !Array.isArray(r[1]) || r[1][0] !== 'problem') throw new Error('problem file must start with (define (problem NAME) …)');
    const objects = sec(r, ':objects').flatMap(o => typed(o.slice(1)));
    const init = (sec(r, ':init')[0] || []).slice(1);
    const g = sec(r, ':goal')[0];
    if (!g) throw new Error('the problem has no :goal');
    return { name: r[1][1], domain: (sec(r, ':domain')[0] || [])[1], objects, init, goal: literals(g[1], 'goal') };
  }
  const fact = a => `(${a.join(' ')})`;
  function isA(t, want, types) { for (let x = t, k = 0; x && k < 20; x = types[x], k++) if (x === want) return true; return want === 'object'; }
  /** Ground every action over the objects, pruning with static predicates (never changed by any effect). */
  function ground(D, P) {
    const objs = [...D.constants, ...P.objects], init = new Set(P.init.map(fact));
    const changed = new Set(D.actions.flatMap(a => a.eff.map(l => l.atom[0])));
    const out = [];
    D.actions.forEach(a => {
      const doms = a.params.map(p => objs.filter(o => isA(o.type, p.type, D.types)).map(o => o.name));
      const statics = a.pre.filter(l => !changed.has(l.atom[0]));
      const bind = (i, env) => {
        if (i === a.params.length) {
          const sub = at => fact(at.map(v => (v.startsWith('?') ? env[v] : v)));
          for (const l of statics) { const f = sub(l.atom); if (l.neg ? init.has(f) : !init.has(f)) return; }
          out.push({ name: `(${[a.name, ...a.params.map(p => env[p.name])].join(' ')})`, schema: a.name, pre: a.pre.filter(l => !l.neg && changed.has(l.atom[0])).map(l => sub(l.atom)), neg: a.pre.filter(l => l.neg && changed.has(l.atom[0])).map(l => sub(l.atom)), add: a.eff.filter(l => !l.neg).map(l => sub(l.atom)), del: a.eff.filter(l => l.neg).map(l => sub(l.atom)), statics: statics.map(l => (l.neg ? 'not ' : '') + sub(l.atom)) });
          return;
        }
        for (const o of doms[i]) bind(i + 1, { ...env, [a.params[i].name]: o });
      };
      bind(0, {});
    });
    return out;
  }
  /** Breadth-first forward state-space planning: returns a shortest plan. */
  function plan(domainText, problemText, limit) {
    const D = parseDomain(domainText), P = parseProblem(problemText);
    const acts = ground(D, P), init = [...new Set(P.init.map(fact))].sort();
    const gp = P.goal.filter(l => !l.neg).map(l => fact(l.atom)), gn = P.goal.filter(l => l.neg).map(l => fact(l.atom));
    const isGoal = s => gp.every(f => s.has(f)) && gn.every(f => !s.has(f));
    const key = s => [...s].sort().join('|');
    const seen = new Map([[key(new Set(init)), null]]), queue = [new Set(init)];
    let head = 0, expanded = 0, generated = 1, found = null, layers = [1];
    const depth = new Map([[key(new Set(init)), 0]]);
    while (head < queue.length) {
      const s = queue[head++], ks = key(s);
      if (isGoal(s)) { found = s; break; }
      expanded++;
      if (expanded > (limit || 60000)) throw new Error(`search stopped after ${limit || 60000} states — the problem is too large for this in-browser planner`);
      for (const a of acts) {
        if (!a.pre.every(f => s.has(f)) || a.neg.some(f => s.has(f))) continue;
        const n = new Set(s); a.del.forEach(f => n.delete(f)); a.add.forEach(f => n.add(f));
        const kn = key(n);
        if (seen.has(kn)) continue;
        seen.set(kn, { prev: ks, act: a }); const d = depth.get(ks) + 1; depth.set(kn, d); layers[d] = (layers[d] || 0) + 1;
        generated++; queue.push(n);
      }
    }
    const steps = [];
    if (found) { for (let k = key(found); seen.get(k); k = seen.get(k).prev) steps.unshift(seen.get(k).act); }
    const states = [init];
    steps.forEach(a => { const s = new Set(states[states.length - 1]); a.del.forEach(f => s.delete(f)); a.add.forEach(f => s.add(f)); states.push([...s].sort()); });
    return { D, P, acts, init, goal: { pos: gp, neg: gn }, found: !!found, steps, states, expanded, generated, layers };
  }

  /* ---- Example domains (written for this site) ---- */
  const ROOMS_D = `(define (domain rooms)
  (:requirements :strips :typing)
  (:types room)
  (:predicates (robot-at ?r - room) (door ?a ?b - room))
  (:action move
    :parameters (?from ?to - room)
    :precondition (and (robot-at ?from) (door ?from ?to))
    :effect (and (robot-at ?to) (not (robot-at ?from)))))`;
  const FETCH_D = `(define (domain fetch)
  (:requirements :strips :typing)
  (:types room item)
  (:predicates (robot-at ?r - room) (door ?a ?b - room)
               (at ?i - item ?r - room) (carrying ?i - item) (hand-free))
  (:action move
    :parameters (?from ?to - room)
    :precondition (and (robot-at ?from) (door ?from ?to))
    :effect (and (robot-at ?to) (not (robot-at ?from))))
  (:action pick
    :parameters (?i - item ?r - room)
    :precondition (and (robot-at ?r) (at ?i ?r) (hand-free))
    :effect (and (carrying ?i) (not (at ?i ?r)) (not (hand-free))))
  (:action drop
    :parameters (?i - item ?r - room)
    :precondition (and (robot-at ?r) (carrying ?i))
    :effect (and (at ?i ?r) (hand-free) (not (carrying ?i)))))`;
  const BLOCKS_D = `(define (domain blocks)
  (:requirements :strips)
  (:predicates (on ?x ?y) (on-table ?x) (clear ?x) (holding ?x) (hand-empty))
  (:action pick-up
    :parameters (?x)
    :precondition (and (clear ?x) (on-table ?x) (hand-empty))
    :effect (and (holding ?x) (not (on-table ?x)) (not (clear ?x)) (not (hand-empty))))
  (:action put-down
    :parameters (?x)
    :precondition (holding ?x)
    :effect (and (on-table ?x) (clear ?x) (hand-empty) (not (holding ?x))))
  (:action stack
    :parameters (?x ?y)
    :precondition (and (holding ?x) (clear ?y))
    :effect (and (on ?x ?y) (clear ?x) (hand-empty) (not (holding ?x)) (not (clear ?y))))
  (:action unstack
    :parameters (?x ?y)
    :precondition (and (on ?x ?y) (clear ?x) (hand-empty))
    :effect (and (holding ?x) (clear ?y) (not (on ?x ?y)) (not (clear ?x)) (not (hand-empty)))))`;
  const WUMPUS_D = `(define (domain cave)
  (:requirements :strips :typing :negative-preconditions)
  (:types cell)
  (:predicates (agent-at ?c - cell) (adj ?a ?b - cell) (pit ?c - cell)
               (wumpus ?c - cell) (gold-at ?c - cell) (has-gold))
  (:action move
    :parameters (?from ?to - cell)
    :precondition (and (agent-at ?from) (adj ?from ?to)
                       (not (pit ?to)) (not (wumpus ?to)))
    :effect (and (agent-at ?to) (not (agent-at ?from))))
  (:action grab
    :parameters (?c - cell)
    :precondition (and (agent-at ?c) (gold-at ?c))
    :effect (and (has-gold) (not (gold-at ?c)))))`;
  const doors = pairs => pairs.map(([a, b]) => `(door ${a} ${b}) (door ${b} ${a})`).join('\n    ');
  const cave = (() => {
    const cells = [], adj = [];
    for (let x = 1; x <= 4; x++) for (let y = 1; y <= 4; y++) { cells.push(`c${x}${y}`); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { const a = x + dx, b = y + dy; if (a >= 1 && a <= 4 && b >= 1 && b <= 4) adj.push(`(adj c${x}${y} c${a}${b})`); }); }
    const rows = []; for (let i = 0; i < adj.length; i += 4) rows.push(adj.slice(i, i + 4).join(' '));
    return `(define (problem cave-4x4)
  (:domain cave)
  (:objects ${cells.join(' ')} - cell)
  (:init (agent-at c11)
    (wumpus c13) (pit c31) (pit c33) (pit c44) (gold-at c23)
    ${rows.join('\n    ')})
  (:goal (and (has-gold) (agent-at c11))))`;
  })();
  const presets = {
    move: { name: 'Move A → B', d: ROOMS_D, p: `(define (problem a-to-b)
  (:domain rooms)
  (:objects room-a room-b - room)
  (:init (robot-at room-a) ${doors([['room-a', 'room-b']])})
  (:goal (robot-at room-b)))`, layout: { 'room-a': [0, 0], 'room-b': [1, 0] } },
    square: { name: 'Four rooms', d: ROOMS_D, p: `(define (problem to-d)
  (:domain rooms)
  (:objects room-a room-b room-c room-d - room)
  ; A — B
  ; |   |
  ; C — D
  (:init (robot-at room-a)
    ${doors([['room-a', 'room-b'], ['room-a', 'room-c'], ['room-b', 'room-d'], ['room-c', 'room-d']])})
  (:goal (robot-at room-d)))`, layout: { 'room-a': [0, 0], 'room-b': [1, 0], 'room-c': [0, 1], 'room-d': [1, 1] } },
    fetch: { name: 'Fetch the ball', d: FETCH_D, p: `(define (problem fetch-ball)
  (:domain fetch)
  (:objects room-a room-b room-c room-d - room ball - item)
  (:init (robot-at room-a) (hand-free) (at ball room-d)
    ${doors([['room-a', 'room-b'], ['room-a', 'room-c'], ['room-b', 'room-d'], ['room-c', 'room-d']])})
  (:goal (and (at ball room-a) (robot-at room-a))))`, layout: { 'room-a': [0, 0], 'room-b': [1, 0], 'room-c': [0, 1], 'room-d': [1, 1] } },
    blocks: { name: 'Blocks (Sussman)', d: BLOCKS_D, p: `(define (problem sussman)
  (:domain blocks)
  (:objects a b c)
  (:init (on c a) (on-table a) (on-table b) (clear c) (clear b) (hand-empty))
  (:goal (and (on a b) (on b c))))` },
    cave: { name: 'Wumpus cave 4×4', d: WUMPUS_D, p: cave }
  };
  VCS.plan = { sexp, parseDomain, parseProblem, ground, plan, presets };

  VCS.defineTopic('ai-planning', {
    tagline: 'A planner is given <b>what actions do</b> (preconditions and effects) and <b>what you want</b> (a goal), and works out the sequence of actions itself. PDDL is the standard language for writing that down; underneath, it is search over sets of facts.',
    A: {
      what: 'Automated planning finds a sequence of actions that transforms an initial state into one satisfying a goal. In the STRIPS model a state is a set of true facts; each action has preconditions (facts that must hold), an add list and a delete list. PDDL (Planning Domain Definition Language) separates a reusable domain file (types, predicates, action schemas) from a problem file (objects, initial state, goal).',
      why: 'Writing a model once and letting a general solver plan is far more flexible than hand-coding behaviour: change the goal or the map and the planner adapts. Planning drives robotics, logistics, space missions, game AI and workflow automation.',
      problem: 'Given a description of actions and a goal, automatically produce a valid (ideally shortest) plan — without writing a special-purpose search for every task.',
      where: 'Mars rovers and spacecraft scheduling, warehouse robots, games (goal-oriented action planning), cyber-security attack graphs, business process automation, and LLM agents that call PDDL planners.',
      happens: 'Parse domain and problem → ground each action schema with every type-correct combination of objects → start from the initial fact set → search: an action is applicable if its preconditions hold; applying it removes the delete list and adds the add list → stop when every goal literal holds → output the action sequence.',
      model: '<b>A recipe book plus a shopping goal:</b> each recipe (action) lists what you must already have (preconditions), what it uses up (delete) and what it produces (add). The planner chains recipes until the goal dish exists.',
      outcomes: ['Describe the STRIPS state and action model.', 'Write PDDL domain and problem files with types, predicates and actions.', 'Ground action schemas and decide applicability.', 'Trace forward state-space planning and explain plan optimality.', 'Discuss limits: the frame problem, partial observability, and contingent or probabilistic planning.']
    },
    B: {
      title: 'A robot butler with a rule book',
      story: 'A robot butler knows only rules: “you can walk through a door if you stand next to it”, “you can pick something up if your hands are free and it is in your room”. Asked to “bring the ball to the living room”, it does not have a pre-written routine. It imagines the world as a list of sticky notes (robot in kitchen, ball in garage, hands free) and tries rules one by one in its head, rewriting the notes, until the notes say “ball in living room”. The sequence of rules it tried is the plan.',
      life: [['📒', 'Rule book', 'Domain file.'], ['📍', 'Today’s situation and request', 'Problem file.'], ['🗒️', 'Sticky notes', 'State = set of facts.'], ['✅', 'Rule requirements', 'Preconditions.'], ['✏️', 'Notes removed / written', 'Delete / add lists.']],
      tech: [['(robot-at room-a)', 'Fact / ground atom', ''], ['(:action move …)', 'Action schema', 'With parameters.'], ['(move room-a room-b)', 'Ground action', 'Parameters bound.'], ['(:goal (and …))', 'Goal condition', 'Partial state.'], ['Plan', 'Action sequence', 'Output.']],
      map: [['Trying rules in your head', 'Forward search', 'Breadth-first gives a shortest plan.'], ['Knowing exactly where everything is', 'Full observability', 'Classical planning assumption.'], ['Not knowing where the pits are', 'Partial observability', 'Needs sensing / contingent plans.']],
      reality: 'Real planners (Fast Downward, LAMA) use heuristic search with automatically derived heuristics such as relaxed plans (ignore delete lists) and landmarks, solving problems with millions of states.'
    },
    C: {
      intro: 'Two files in, one plan out. Planning is search where states are sets of facts and edges are ground actions.',
      math: `<div class="formula">a applicable in s ⇔ pre⁺(a) ⊆ s and pre⁻(a) ∩ s = ∅ &nbsp;&nbsp;&nbsp; result(s, a) = (s \\ del(a)) ∪ add(a)</div>
        <div class="formula" style="font-size:1rem">ground actions per schema = Π over parameters of |objects of that type| &nbsp;·&nbsp; reachable states ≤ 2^(#ground facts)</div>`,
      diagram: {
        w: 1100, h: 250, title: 'PDDL planning pipeline', desc: 'The domain file supplies types, predicates and action schemas; the problem file supplies objects, initial facts and the goal. The planner grounds the schemas into concrete actions, runs forward search from the initial state applying add and delete lists, and returns a plan when the goal holds.',
        nodes: [['dom', 20, 40, 170, 64, 'Domain file', 'types, predicates, actions', 'blue'], ['prob', 20, 150, 170, 64, 'Problem file', 'objects, init, goal', 'amber'], ['gr', 260, 95, 170, 64, 'Ground', 'bind parameters', 'purple'], ['srch', 500, 95, 190, 64, 'Forward search', 'states = fact sets', 'green'], ['apply', 760, 30, 170, 60, 'Apply action', 's − del + add', 'slate'], ['plan', 760, 160, 170, 60, 'Plan', 'when goal ⊆ s', 'green']],
        edges: [['dom', 'gr', ''], ['prob', 'gr', ''], ['gr', 'srch', 'ground actions'], ['srch', 'apply', 'applicable'], ['apply', 'srch', 'new state', { via: [[845, 110]] }], ['srch', 'plan', 'goal']]
      },
      legend: [['purple', 'Grounding multiplies schemas by objects'], ['green', 'Search finds the action sequence']]
    },
    D: {
      intro: 'Pick an example or edit the PDDL directly, then press <b>Plan</b>. The planner in this page really parses the files, grounds every action, and runs breadth-first forward search. Step through the plan: each step shows the action, its preconditions (all satisfied), the facts it deletes (red) and adds (green), and a picture of the world.',
      whatif: 'In the Wumpus cave, move the wumpus with <code>(wumpus c22)</code> or add a pit at <code>c12</code> and re-plan: the route changes, or the planner proves no plan exists. In Blocks, the Sussman anomaly shows why solving goals one at a time fails — the planner interleaves them.',
      reality: 'Supported PDDL: :strips, :typing (with type hierarchies), :negative-preconditions, constants. Not supported: disjunction, quantifiers, conditional effects, numeric fluents, durative actions. Breadth-first search guarantees the fewest actions but stops at 60 000 states.'
    },
    E: [
      ['Model the domain', 'Declare types, predicates and action schemas with :parameters, :precondition and :effect.', 'Reusable physics of the world.', 'Modeller', 'Knowledge', 'Domain file', 'Problem.'],
      ['Model the problem', 'List objects, every initially true fact (closed world: unlisted = false) and the goal.', 'One concrete task.', 'Modeller', 'Task', 'Problem file', 'Ground.'],
      ['Ground', 'Instantiate each schema with every type-correct object tuple; drop those whose static preconditions fail.', 'Search works on concrete actions.', 'Planner', 'Both files', 'Ground actions', 'Search.'],
      ['Search the state space', 'From the initial state, expand applicable actions breadth-first (or with a heuristic), skipping repeated states.', 'Finds a path to a goal state.', 'Planner', 'Ground actions', 'Search tree', 'Apply.'],
      ['Apply an action', 'New state = (state − delete list) ∪ add list; facts not mentioned persist (STRIPS assumption).', 'Solves the frame problem by default.', 'Planner', 'State, action', 'Successor state', 'Goal test.'],
      ['Goal test & plan', 'When all positive goal facts hold and negative ones do not, read off the actions on the path.', 'The output plan.', 'Planner', 'Goal state', 'Plan', 'Execute.']
    ],
    F: [
      { term: 'STRIPS representation', alias: ['strips', 'state', 'fact', 'closed world assumption', 'ground atom'], def: 'A state is a set of ground atoms; anything not listed is false (closed world).', purpose: 'Compact, searchable world model.', how: 'Actions add and delete atoms.', example: '{(robot-at room-a), (hand-free)}', related: 'Action', deep: '<p>Named after the Stanford Research Institute Problem Solver (1971).</p>' },
      { term: 'Action schema', alias: ['action', 'operator', 'precondition', 'effect', 'add list', 'delete list'], def: 'Parameterised action with preconditions and effects (add and delete lists).', purpose: 'Describe many concrete actions at once.', how: 'Applicable if preconditions hold.', example: '(move ?from ?to).', related: 'Grounding', deep: '<p>Negative preconditions (not …) require :negative-preconditions.</p>' },
      { term: 'PDDL domain file', alias: ['pddl', 'domain file', 'predicates', 'types', 'requirements'], def: 'Declares requirements, types, predicates and action schemas.', purpose: 'Reusable across problems.', how: '(define (domain name) …).', example: 'rooms / fetch / blocks domains.', related: 'Problem file', deep: '<p>PDDL 2.1+ adds numeric fluents and durative actions; 3.0 preferences.</p>' },
      { term: 'PDDL problem file', alias: ['problem file', 'objects', 'init', 'goal'], def: 'Objects, initial state and goal for one task.', purpose: 'Instance of a domain.', how: '(define (problem p) (:domain d) …).', example: 'fetch-ball.', related: 'Domain file', deep: '<p>The goal is a partial state: unspecified facts may be anything.</p>' },
      { term: 'Grounding', alias: ['grounding', 'instantiation', 'static predicate'], def: 'Replacing parameters with objects to get concrete actions.', purpose: 'Search needs concrete actions.', how: 'Cartesian product per type, pruned by static facts.', example: '(move ?from ?to) over 4 rooms → 16, only 8 with doors.', related: 'Search', deep: '<p>Static predicates (never in an effect, e.g. door, adj) are checked once at grounding.</p>' },
      { term: 'Forward state-space planning', alias: ['forward search', 'progression', 'state space planning', 'regression', 'backward search'], def: 'Search from the initial state applying actions.', purpose: 'Find a plan.', how: 'BFS for shortest; heuristics for scale.', example: 'Simulation.', related: 'Search algorithms', deep: '<p>Backward (regression) search starts from the goal; relaxed-plan heuristics ignore delete lists.</p>' },
      { term: 'Frame problem', alias: ['frame problem', 'persistence'], def: 'How to say what does not change after an action.', purpose: 'Avoid listing every unchanged fact.', how: 'STRIPS: everything not deleted persists.', example: 'Moving does not change the ball’s room.', related: 'STRIPS', deep: '<p>Logic-based formalisms need explicit frame axioms.</p>' },
      { term: 'Partial observability & contingent planning', alias: ['partial observability', 'contingent planning', 'belief state', 'sensing action', 'conformant planning', 'wumpus world'], def: 'When the agent does not know the full state it plans over belief states, possibly with sensing actions and branches.', purpose: 'Real worlds are uncertain.', how: 'Contingent planning, conformant planning, or MDP/POMDP models.', example: 'Wumpus with unknown pits: sense breeze/stench, branch the plan.', related: 'MDPs', deep: '<p>Classical PDDL assumes full observability and deterministic actions.</p>' }
    ],
    G: function () {
      const Pl = VCS.plan, R = Pl.plan(presets.blocks.d, presets.blocks.p), F = Pl.plan(presets.fetch.d, presets.fetch.p);
      const bySchema = R.acts.reduce((m, a) => { m[a.schema] = (m[a.schema] || 0) + 1; return m; }, {});
      return {
        intro: 'Blocks world, Sussman anomaly: C is on A; A and B are on the table. Goal: A on B and B on C.',
        steps: [
          ['Ground the actions', `<div class="calc">3 blocks → pick-up ${bySchema['pick-up']}, put-down ${bySchema['put-down']}, stack ${bySchema.stack}, unstack ${bySchema.unstack}  (total ${R.acts.length})</div>`],
          ['Initial state', `<div class="calc">${R.init.join(' ')}</div>`],
          ['Why one-goal-at-a-time fails', '<div class="calc">(on a b) first: unstack c a, put-down c, pick-up a, stack a b → tower a-on-b, but (on b c) now needs b clear → must undo a\n(on b c) first: pick-up b, stack b c → tower b-on-c-on-a, but (on a b) needs a clear → must undo b and c</div>'],
          ['Breadth-first plan', `<div class="calc">${R.steps.map((a, i) => `${i + 1}. ${a.name}   −{${a.del.join(' ')}} +{${a.add.join(' ')}}`).join('\n')}\nstates expanded: ${R.expanded}, generated: ${R.generated}</div>`],
          ['Second problem — fetch', `<div class="calc">${F.steps.map((a, i) => `${i + 1}. ${a.name}`).join('\n')}</div>`]
        ],
        result: `<p>The shortest plan has <b>${R.steps.length} actions</b>: ${R.steps.map(a => a.name).join(', ')}. The fetch task needs ${F.steps.length} actions.</p>`,
        interpret: 'The planner interleaves the two goals — clearing C off A, building B on C, then A on B — which a naive goal-by-goal strategy cannot do. Breadth-first search guarantees no shorter plan exists.',
        tryit: ['How many ground move actions are there with 4 rooms in a square?', '<p>4 × 4 = 16 combinations, but only <b>8</b> survive grounding because door is static and only 8 directed doors exist.</p>']
      };
    },
    H: {
      tables: [{ title: 'Planning vs search vs MDPs', head: ['', 'Classical planning', 'Path search', 'MDP'], rows: [['State', 'Set of facts (factored)', 'Atomic node', 'Atomic or factored'], ['Actions', 'Schemas with pre/effects', 'Edges', 'Stochastic transitions'], ['Output', 'Action sequence', 'Path', 'Policy'], ['Observability', 'Full', 'Full', 'Full (POMDP: partial)'], ['Typical solver', 'Heuristic forward search', 'A*', 'Value iteration']] },
        { title: 'PDDL sections', head: ['Section', 'File', 'Contains'], rows: [[':requirements', 'domain', ':strips :typing :negative-preconditions …'], [':types', 'domain', 'type hierarchy'], [':predicates', 'domain', 'relations with typed arguments'], [':action', 'domain', ':parameters, :precondition, :effect'], [':objects', 'problem', 'named objects with types'], [':init', 'problem', 'true facts at start'], [':goal', 'problem', 'condition to achieve']] }],
      choose: { options: ['Classical planner', 'Hand-coded search', 'MDP / RL'], questions: [['Are actions deterministic and the world fully known?', [3, 2, 0], [0, 0, 2], 'Classical assumptions.'], ['Will goals or maps change often?', [3, 0, 1], [0, 2, 0], 'Declarative models adapt.'], ['Do outcomes have probabilities?', [0, 0, 3], [2, 1, 0], 'Use MDPs.']] }
    },
    I: {
      adv: [['Declarative', 'Describe what, not how.'], ['General solvers', 'One planner, many domains.'], ['Explainable', 'Plans are readable action lists.'], ['Composable', 'Same domain, many problems.']],
      dis: [['Modelling effort', 'Bugs in PDDL give wrong plans.'], ['State explosion', 'Grounding and search grow fast.'], ['Classical assumptions', 'Deterministic, fully observable.']],
      lim: [['Uncertainty', 'Needs contingent / probabilistic planning.'], ['Time and resources', 'Need PDDL 2.1+.'], ['Execution', 'Plans may fail in the real world → re-planning.']],
      apps: [['Space', 'Mission scheduling.'], ['Logistics', 'Delivery robots.'], ['Games', 'GOAP enemies.'], ['Agents', 'LLM + planner pipelines.']]
    },
    J: {
      defs: [['STRIPS action', `${kw('Preconditions, add list, delete list')}.`], ['Grounding', `Binding action parameters to ${kw('objects')}.`], ['Closed-world assumption', `Facts not stated are ${kw('false')}.`]],
      two: [['Difference between domain and problem files?', `<p>Domain: ${kw('types, predicates, actions')}; problem: ${kw('objects, init, goal')}.</p>`], ['What is the frame problem?', `<p>Specifying ${kw('what stays unchanged')}; STRIPS assumes persistence.</p>`], ['When is an action applicable?', `<p>All ${kw('positive preconditions')} hold and no negative ones do.</p>`]],
      five: [['Write a PDDL move action for a robot between connected rooms.', '<p>See the rooms domain in the simulation.</p>'], ['Explain the Sussman anomaly.', '<p>Achieving goals one at a time undoes earlier goals; the plan must interleave them.</p>']],
      ten: [['Model the Wumpus world in PDDL, explain how a planner solves it and discuss partial observability.', '<p>Types/predicates (agent-at, adj, pit, wumpus, gold-at, has-gold), actions (move with not pit/not wumpus, grab), problem with adjacency; grounding and BFS; plan; partial observability → sensing actions (breeze, stench), belief states, contingent planning or POMDPs; conclusion.</p>']],
      numerical: [['move(?from ?to) with 16 cells: ground actions before pruning?', '<div class="calc">16 × 16 = <span class="hl">256</span></div>'], ['Same with static (adj): how many survive in a 4 × 4 grid?', '<div class="calc">directed adjacencies: 2 × (3×4 + 3×4) = <span class="hl">48</span></div>']],
      marks: '<ul class="mb-0"><li>Correct syntax: 2.</li><li>Predicates & types: 2.</li><li>Actions (pre/effects): 4.</li><li>Problem + plan: 2.</li></ul>',
      keywords: ['STRIPS', 'PDDL', 'domain', 'problem', 'precondition', 'effect', 'add list', 'delete list', 'grounding', 'forward search', 'closed world', 'frame problem', 'partial observability']
    },
    K: [
      { t: 'mcq', q: 'Which file contains the :init section?', o: ['Domain', 'Problem', 'Both', 'Neither'], a: 1, why: 'Initial state is task-specific.', no: ['Domain has actions.', null, 'No.', 'No.'] },
      { t: 'tf', q: 'True or false: in STRIPS, facts not mentioned in an action’s effects remain unchanged.', a: true, why: 'Persistence assumption.' },
      { t: 'fill', q: 'New state = (state − delete list) ∪ ____.', a: ['add list', 'add'], why: 'Progression.' },
      { t: 'num', q: 'move(?from ?to - room) with 5 rooms: ground actions before pruning?', a: 25, tol: 0, why: '5 × 5.' },
      { t: 'mcq', q: 'An action is applicable in state s when…', o: ['Its add list ⊆ s', 'Its positive preconditions ⊆ s and negative ones are absent', 'The goal holds', 'Its delete list is empty'], a: 1, why: 'Definition.', no: ['Effects, not preconditions.', null, 'Unrelated.', 'No.'] },
      { t: 'scn', q: 'Your planner returns no plan for the cave. The most likely modelling bug?', o: ['Missing adjacency facts in :init', 'Too many objects', 'Using BFS', 'Typing'], a: 0, why: 'Closed world: missing adj = no moves.', no: [null, 'Only slower.', 'BFS is complete.', 'Unlikely.'] },
      { t: 'mcq', q: 'Breadth-first forward planning returns…', o: ['Any plan', 'A plan with the fewest actions', 'The cheapest weighted plan', 'A policy'], a: 1, why: 'Unit-cost BFS.', no: ['Stronger.', null, 'Needs costs.', 'MDP.'] },
      { t: 'order', q: 'Order the planning pipeline.', o: ['Write domain', 'Write problem', 'Ground actions', 'Search from the initial state', 'Return the plan when the goal holds'], why: 'Section E.' },
      { t: 'match', q: 'Match PDDL keyword and meaning.', o: [[':parameters', 'variables of an action'], [':precondition', 'must hold before'], [':effect', 'add and delete facts'], [':goal', 'condition to reach']], why: 'Syntax.' },
      { t: 'tf', q: 'True or false: classical planning handles unknown pit locations directly.', a: false, why: 'Needs partial-observability extensions.' },
      { t: 'mcq', q: 'Why is (door ?a ?b) called a static predicate?', o: ['It has two arguments', 'No action ever changes it', 'It is in the goal', 'It is typed'], a: 1, why: 'Can be checked at grounding.', no: ['Irrelevant.', null, 'No.', 'No.'] }
    ],
    L: { scenario: 'A teammate asks why you would write PDDL instead of just coding the robot’s behaviour.', model: '<p>“With PDDL I only describe the <b>rules of the world</b> — each action’s preconditions and what it adds or removes — and the <b>task</b>: the objects, the starting facts and the goal. A general planner then <b>grounds</b> the actions over my objects and searches through states (sets of facts) until the goal holds, returning the action sequence. If the map changes or I ask for a different goal, I edit a few facts, not the code. The catch is that classical PDDL assumes we know everything and actions always work; with hidden pits or slippery floors we need sensing and contingent plans, or an MDP.”</p>', checklist: ['Domain vs problem', 'Preconditions, add, delete', 'Grounding', 'State-space search', 'Flexibility', 'Classical limits'] },
    M: {
      myths: [['The planner understands the world.', 'It only manipulates the symbols you modelled.', ''], ['Unlisted facts are unknown.', 'Closed world: they are false.', ''], ['Goals can be achieved one at a time.', 'Sussman anomaly.', ''], ['PDDL is a programming language.', 'It is declarative; there is no control flow.', ''], ['Any planner output is shortest.', 'Only optimal planners (e.g. BFS, A* with admissible h) guarantee it.', '']],
      sheet: { def: 'STRIPS/PDDL planning: states are fact sets; actions have preconditions, add and delete lists; search from init to goal.', flow: 'domain + problem → ground → forward search → apply (s − del + add) → goal → plan', points: ['Domain: types, predicates, actions.', 'Problem: objects, init, goal.', 'Closed world.', 'Static predicates prune grounding.', 'Partial observability → contingent planning.'], keywords: ['STRIPS', 'PDDL', 'grounding', 'precondition', 'effect'], formula: 's′ = (s − del(a)) ∪ add(a)' }
    }
  });
})();
