/* VisualCS content — independent sets: independent, maximal and maximum independent sets, colour classes as independent sets, greedy sequential MIS, Luby's randomised parallel MIS in O(lg n) rounds, colouring by repeated MIS peeling, and balanced (equitable) colouring for parallel computing, where colour classes are batches of tasks that can run together (sections A–M). Simulation: js/viz/independent-sets.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const rng = seed => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const adjOf = (n, E) => { const a = Array.from({ length: n }, () => new Set()); E.forEach(([u, v]) => { a[u].add(v); a[v].add(u); }); return a; };
  const isIndependent = (adj, S) => S.every(u => S.every(v => u === v || !adj[u].has(v)));
  const isMaximal = (adj, S) => { const s = new Set(S); return isIndependent(adj, S) && adj.every((nb, v) => s.has(v) || [...nb].some(u => s.has(u))); };
  /** Greedy MIS: scan vertices in order, add if no neighbour chosen. */
  const greedyMIS = (adj, order) => { const inS = new Set(), out = []; order.forEach(v => { if (![...adj[v]].some(u => inS.has(u))) { inS.add(v); out.push(v); } }); return out; };
  /** Maximum independent set by exhaustive search (small n). */
  function maximum(adj) { const n = adj.length; let best = []; for (let m = 0; m < 1 << n; m++) { const S = []; for (let v = 0; v < n; v++) if (m >> v & 1) S.push(v); if (S.length > best.length && isIndependent(adj, S)) best = S; } return best; }
  /** Luby (random-priority variant): each round, live vertices with a priority above all live neighbours join; they and their neighbours leave. */
  function luby(adj, seed) { const r = rng(seed), n = adj.length, live = new Set(adj.map((_, v) => v)), S = [], rounds = []; while (live.size) { const pr = {}; live.forEach(v => { pr[v] = r(); }); const win = [...live].filter(v => [...adj[v]].every(u => !live.has(u) || pr[u] < pr[v])); win.forEach(v => S.push(v)); const gone = new Set(win); win.forEach(v => adj[v].forEach(u => gone.add(u))); gone.forEach(v => live.delete(v)); rounds.push({ win, removed: gone.size, left: live.size }); } return { S, rounds }; }
  /** Colour by repeatedly peeling a (Luby) MIS off the remaining graph. */
  function peelColour(adj, seed) { const n = adj.length, col = Array(n).fill(-1); let c = 0, left = new Set(adj.map((_, v) => v)); while (left.size) { const ids = [...left], idx = new Map(ids.map((v, i) => [v, i])), sub = ids.map(v => new Set([...adj[v]].filter(u => left.has(u)).map(u => idx.get(u)))); luby(sub, seed + c).S.forEach(i => { col[ids[i]] = c; left.delete(ids[i]); }); c++; } return col; }
  /** First-fit greedy colouring, and a balanced variant choosing the least-used permissible colour among the first-fit palette. */
  function firstFit(adj, order) { const col = Array(adj.length).fill(-1); order.forEach(v => { const used = new Set([...adj[v]].map(u => col[u])); let c = 0; while (used.has(c)) c++; col[v] = c; }); return col; }
  /** Balanced colouring by shuffling (Lu et al.): start from a colouring, move vertices from over-full classes to the least-filled permissible class below the target n/k; k never grows. */
  function balanced(adj, col0) { const col = col0.slice(), k = Math.max(...col) + 1, size = Array(k).fill(0); col.forEach(c => size[c]++); const target = Math.ceil(col.length / k); let moved = 0; for (let pass = 0; pass < 5; pass++) col.forEach((c, v) => { if (size[c] <= target) return; const used = new Set([...adj[v]].map(u => col[u])); let best = -1; for (let d = 0; d < k; d++) if (d !== c && !used.has(d) && size[d] < target && (best < 0 || size[d] < size[best])) best = d; if (best >= 0) { size[c]--; size[best]++; col[v] = best; moved++; } }); return Object.assign(col, { moved }); }
  const classes = col => { const s = []; col.forEach(c => { s[c] = (s[c] || 0) + 1; }); return s; };
  const validColouring = (adj, col) => adj.every((nb, v) => [...nb].every(u => col[u] !== col[v]));
  /** Petersen graph. */
  const PETERSEN = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [0, 5], [1, 6], [2, 7], [3, 8], [4, 9], [5, 7], [7, 9], [9, 6], [6, 8], [8, 5]];
  const randomGraph = (n, p, seed) => { const r = rng(seed), E = []; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (r() < p) E.push([i, j]); return E; };
  VCS.indep = { rng, adjOf, isIndependent, isMaximal, greedyMIS, maximum, luby, peelColour, firstFit, balanced, classes, validColouring, PETERSEN, randomGraph };

  VCS.defineTopic('independent-sets', {
    tagline: 'An <b>independent set</b> has no two adjacent vertices — exactly a colour class. A <b>maximal</b> one cannot be extended; a <b>maximum</b> one is largest. <b>Luby’s algorithm</b> finds a maximal set in parallel in O(lg n) rounds, and <b>balanced colouring</b> keeps the classes — batches of parallel tasks — evenly sized.',
    A: {
      what: 'An independent set in a graph G = (V, E) is a set S of vertices no two of which are adjacent. In a valid colouring, the vertices of each colour form an independent set, so colouring a graph with k colours is the same as partitioning V into k independent sets — and peeling off independent sets one after another is a way to colour. Two kinds of “biggest” set must be distinguished. A maximal independent set (MIS) is one that is not a subset of any other independent set: you cannot add any vertex without breaking independence. Equivalently, if S is maximal, every vertex not in S has at least one neighbour in S (S is a dominating set), and every edge has at least one endpoint outside S. A maximum independent set is one of the largest possible size for the graph; its size is the independence number α(G). Every maximum independent set is maximal, but not conversely: in a star with one centre and n − 1 leaves, {centre} is maximal (every leaf touches it) but tiny, while the n − 1 leaves form the maximum set. Finding a maximum independent set is NP-hard (it is equivalent to finding a maximum clique in the complement graph and to a minimum vertex cover, V − S), but finding a maximal one is easy: scan the vertices in any order and add each vertex that has no neighbour already chosen — O(V + E), though the result depends on the order. That greedy scan is inherently sequential, because each decision depends on all earlier ones. Luby’s algorithm (1985) computes an MIS in parallel: in each round every remaining vertex picks a random priority; every vertex whose priority beats all its remaining neighbours’ joins S; the winners and their neighbours are removed from the graph. Winners are never adjacent (adjacent vertices cannot both be local maxima), and each round removes a constant fraction of the remaining edges in expectation, so O(lg n) rounds suffice with high probability; each round is a simple local computation, ideal for GPUs and distributed systems. Repeatedly extracting an MIS from the uncoloured vertices and giving it the next colour yields a parallel colouring (the idea behind Jones–Plassmann colouring, which colours local maxima with the smallest available colour). Colouring for parallel computing has a further concern. Traditional colouring minimises the number of colours, but greedy first-fit tends to put many vertices in the first colours and few in the last, creating imbalance among the colour classes. When colour classes are sets of tasks that can safely run concurrently — updates in a parallel graph algorithm, Gauss–Seidel sweeps, scheduling conflicting jobs — a tiny class leaves processors idle while a huge class becomes a bottleneck. Balanced colouring tries to equalise class sizes without using more colours than a regular algorithm would: for instance, keep the first-fit palette of k colours and shuffle vertices from over-full classes into permissible under-full ones (Lu et al., “Balanced coloring for parallel computing applications”, IPDPS 2015). Equitable colouring is the theoretical version: class sizes differ by at most one, and the Hajnal–Szemerédi theorem guarantees an equitable (Δ + 1)-colouring for every graph.',
      why: 'Independent sets identify work that can happen at the same time without conflict, and Luby’s algorithm is the textbook example of symmetry breaking in parallel and distributed computing.',
      problem: 'Choose vertices with no two adjacent — as many as possible, or quickly and in parallel — and use them to schedule conflict-free parallel work.',
      where: 'Parallel graph algorithms and GPU colouring, wireless scheduling (non-interfering transmitters), distributed leader election, register allocation, sparse matrix computations (multicolour Gauss–Seidel), map labelling.',
      happens: 'Random priorities → local maxima join S → remove S and its neighbours → repeat (O(lg n) rounds) → peel MIS sets as colour classes → balance sizes.',
      model: '<b>A room of people who must not sit next to rivals:</b> each round, anyone who outranks all their remaining rivals takes a seat in the group, and their rivals leave the queue — quickly, everyone is either seated or blocked.',
      outcomes: ['Define independent, maximal and maximum independent sets.', 'Relate colour classes to independent sets.', 'Compute an MIS greedily and with Luby’s algorithm.', 'Explain why maximum IS is NP-hard but maximal is easy.', 'Explain balanced colouring for parallel tasks.']
    },
    B: {
      title: 'Six batches, one with a single task',
      story: 'A simulation updates the vertices of a mesh in parallel, but neighbours must not be updated simultaneously. Colouring the mesh gives batches: all vertices of one colour can update together. A first-fit colouring of a 300-vertex sparse graph uses six colours with class sizes 99, 85, 62, 35, 18 and 1. The last batch keeps a single processor busy while the rest idle, and the first one is a bottleneck. Shuffling vertices from over-full classes into permissible under-full ones keeps the same six colours and gives 50, 50, 50, 50, 50, 50. The independent batches themselves came from Luby rounds: every vertex flipped a random priority, the local winners claimed the batch, and in a handful of rounds every vertex was settled.',
      life: [['🪑', 'Seating rivals apart', 'Independent set.'], ['📻', 'Non-interfering transmitters', 'Wireless scheduling.'], ['🧪', 'Exam timetable slots', 'Colour classes.'], ['🍽️', 'Dining philosophers', 'Who eats now.'], ['🏁', 'Heats in a race', 'Balanced groups.']],
      tech: [['Luby MIS', 'Parallel, distributed', ''], ['Jones–Plassmann', 'Parallel colouring', ''], ['Multicolour Gauss–Seidel', 'Sparse solvers', ''], ['Vertex cover / clique', 'Complementary problems', '']],
      map: [['Seated group', 'Independent set', ''], ['No one else fits', 'Maximal', ''], ['Largest possible group', 'Maximum', ''], ['Batches of equal size', 'Balanced colouring', '']],
      reality: 'Maximum independent set cannot even be approximated well in general graphs (within n^(1−ε)), so practical systems settle for maximal sets plus heuristics.'
    },
    C: {
      intro: 'Maximal is local and easy; maximum is global and hard.',
      math: `<div class="formula">S independent ⟺ no edge inside S &nbsp;·&nbsp; maximal ⟺ every v ∉ S has a neighbour in S &nbsp;·&nbsp; α(G) = |maximum S| = |V| − min vertex cover</div>
        <div class="formula">Luby: O(lg n) rounds w.h.p. · k-colouring = partition of V into k independent sets · equitable: class sizes differ by ≤ 1</div>`,
      diagram: {
        w: 1100, h: 200, title: 'One Luby round', desc: 'Random priorities, local maxima join, they and their neighbours leave.',
        nodes: [['g', 10, 70, 180, 60, 'Remaining graph', 'live vertices', 'slate'], ['p', 240, 70, 190, 60, 'Random priority', 'each vertex', 'amber'], ['w', 480, 70, 200, 60, 'Local maxima', 'join S', 'green'], ['r', 730, 70, 180, 60, 'Remove S + N(S)', '', 'red'], ['d', 950, 70, 130, 60, 'Empty?', 'else repeat', 'blue']],
        edges: [['g', 'p', ''], ['p', 'w', ''], ['w', 'r', ''], ['r', 'd', ''], ['d', 'g', 'no']]
      },
      legend: [['amber', 'Randomise'], ['green', 'Select'], ['red', 'Remove']]
    },
    D: {
      intro: 'Compare maximal and maximum sets on a star and the Petersen graph, run Luby’s rounds, then compare first-fit and balanced colour classes.',
      whatif: 'Change the seed: does Luby’s set size change? Does the number of rounds?',
      reality: 'On GPUs, Luby-style colouring of million-vertex graphs takes milliseconds.'
    },
    E: [
      ['Independent sets', 'No two adjacent.', 'Colour classes.', 'Complement: clique', 'Graph', 'Sets', 'Maximal.'],
      ['Maximal vs maximum', 'Can’t extend vs largest.', 'Easy vs NP-hard.', 'Star example', 'Graph', 'α(G)', 'Greedy.'],
      ['Greedy MIS', 'Scan and add.', 'Sequential.', 'Order matters', 'Order', 'MIS', 'Luby.'],
      ['Luby', 'Random local maxima.', 'O(lg n) rounds.', 'Parallel', 'Graph', 'MIS', 'Colour.'],
      ['Colour by peeling', 'MIS per colour.', 'Parallel colouring.', 'Jones–Plassmann', 'Graph', 'Colouring', 'Balance.'],
      ['Balanced colouring', 'Equal class sizes.', 'Parallel batches.', 'Equitable', 'Colouring', 'Balanced', 'Done.']
    ],
    F: [
      { term: 'Independent set', alias: ['independent set', 'independent sets', 'stable set'], def: 'A set of vertices with no edge between any two of them.', purpose: 'Conflict-free selection.', how: 'Check pairs.', example: 'A colour class.', related: 'Clique', deep: '<p>Clique in the complement graph.</p>' },
      { term: 'Maximal independent set', alias: ['maximal independent set', 'mis', 'maximal'], def: 'An independent set not contained in any larger independent set.', purpose: 'Easy to compute.', how: 'Greedy or Luby.', example: '{centre} of a star.', related: 'Dominating set', deep: '<p>Every outside vertex has a neighbour inside.</p>' },
      { term: 'Maximum independent set', alias: ['maximum independent set', 'independence number', 'α(g)'], def: 'An independent set of the largest possible size.', purpose: 'Optimal selection.', how: 'NP-hard search.', example: 'Leaves of a star.', related: 'Vertex cover', deep: '<p>α(G) + τ(G) = |V|.</p>' },
      { term: 'Luby’s algorithm', alias: ['luby', 'luby’s algorithm', "luby's algorithm", 'parallel mis'], def: 'Parallel MIS: random priorities, local maxima join, remove them and neighbours, repeat.', purpose: 'O(lg n) parallel rounds.', how: 'Local comparisons.', example: 'GPU colouring.', related: 'Jones–Plassmann', deep: '<p>Symmetry breaking.</p>' },
      { term: 'Colour class', alias: ['colour class', 'color class', 'colour classes'], def: 'The set of vertices with one colour — always an independent set.', purpose: 'Batches of parallel work.', how: 'Partition by colour.', example: 'Exam slot.', related: 'Graph colouring', deep: '<p>k colours = k independent sets.</p>' },
      { term: 'Balanced colouring', alias: ['balanced colouring', 'balanced coloring', 'equitable colouring', 'equitable coloring'], def: 'A colouring whose classes have nearly equal sizes.', purpose: 'Load balance in parallel computing.', how: 'Shuffle vertices to under-full permissible classes.', example: '50 × 6 vs 99-85-62-35-18-1.', related: 'Hajnal–Szemerédi', deep: '<p>Equitable: sizes differ by ≤ 1.</p>' },
      { term: 'Greedy MIS', alias: ['greedy mis', 'sequential mis', 'first-fit'], def: 'Scan vertices; add each with no chosen neighbour.', purpose: 'Simple maximal set.', how: 'O(V + E).', example: 'Order changes result.', related: 'Luby', deep: '<p>Inherently sequential.</p>' }
    ],
    G: function () {
      const I = VCS.indep, star = I.adjOf(7, [1, 2, 3, 4, 5, 6].map(v => [0, v])), P = I.adjOf(10, I.PETERSEN);
      const sg = I.greedyMIS(star, [0, 1, 2, 3, 4, 5, 6]), sm = I.maximum(star);
      const pg = I.greedyMIS(P, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]), pm = I.maximum(P);
      const big = I.adjOf(300, I.randomGraph(300, 0.02, 5)), L = I.luby(big, 9);
      const order = [...Array(300).keys()], ff = I.firstFit(big, order), k = Math.max(...ff) + 1, bal = I.balanced(big, ff);
      const pc = I.peelColour(big, 3);
      return {
        intro: 'Star, Petersen and a random 300-vertex graph.',
        steps: [
          ['Star K₁,₆', `<div class="calc">greedy from centre {${sg}} (maximal ${I.isMaximal(star, sg)}) · maximum size ${sm.length}</div>`],
          ['Petersen graph', `<div class="calc">greedy {${pg.join(',')}} size ${pg.length} · α = ${pm.length}</div>`],
          ['Luby on G(300, 0.02)', `<div class="calc">${L.rounds.length} rounds · |S| = ${L.S.length} · maximal ${I.isMaximal(big, L.S)} · per round ${L.rounds.map(r => r.win.length).join(', ')}</div>`],
          ['First-fit vs balanced', `<div class="calc">${k} colours · first-fit classes ${I.classes(ff).join(', ')} · balanced ${I.classes(bal).join(', ')} · valid ${I.validColouring(big, bal)}</div>`],
          ['Colour by peeling MIS', `<div class="calc">${Math.max(...pc) + 1} colours · valid ${I.validColouring(big, pc)}</div>`]
        ],
        result: `<p>Luby settled 300 vertices in ${L.rounds.length} rounds; balancing flattened class sizes with the same ${k} colours.</p>`,
        interpret: 'Maximal is easy and parallel; maximum is hard; balance matters when classes are parallel batches.',
        tryit: ['Is {centre} of a star a maximum independent set?', '<div class="calc">Maximal yes, maximum <span class="hl">no</span></div>'],
        verify: { sg, sm: sm.length, pg: pg.length, pm: pm.length, rounds: L.rounds.length, ls: L.S.length, lmax: I.isMaximal(big, L.S), k, ff: I.classes(ff), bal: I.classes(bal), bv: I.validColouring(big, bal), pc: Math.max(...pc) + 1, pcv: I.validColouring(big, pc) }
      };
    },
    H: {
      tables: [
        { title: 'Maximal vs maximum independent set', head: ['', 'Maximal', 'Maximum'], rows: [['Definition', 'Cannot add a vertex', 'Largest size'], ['Complexity', 'O(V + E) greedy', 'NP-hard'], ['Parallel', 'Luby, O(lg n) rounds', 'No'], ['Relation', 'Every maximum is maximal', 'Not conversely']] },
        { title: 'Colouring goals', head: ['Goal', 'Method', 'Concern'], rows: [['Few colours', 'Greedy / DSatur', 'Imbalanced classes'], ['Parallel speed', 'Luby / Jones–Plassmann', 'Rounds'], ['Balanced classes', 'Shuffle to under-full classes', 'Same k'], ['Equitable', 'Hajnal–Szemerédi', 'Δ + 1 colours']] }
      ],
      choose: { options: ['Luby MIS', 'Exact maximum IS', 'Greedy MIS'], questions: [['Distributed radio network must pick non-interfering transmitters', [3, 0, 1], [1, 0, 0], 'Parallel.'], ['Small graph, need the largest conflict-free set', [0, 3, 1], [0, 1, 0], 'Exact.'], ['Single thread, quick maximal set', [1, 0, 3], [0, 0, 1], 'Linear scan.']] }
    },
    I: {
      adv: [['Parallel', 'Luby in O(lg n) rounds.'], ['Simple', 'Local rules.'], ['Colouring', 'Peel MIS per class.'], ['Balance', 'Better load distribution.']],
      dis: [['Maximal can be small', 'Star centre.'], ['Maximum is NP-hard', 'Exponential exact search.'], ['Randomness', 'Results vary with seed.']],
      lim: [['Approximation hardness', 'Maximum IS.'], ['Communication cost', 'Distributed rounds.'], ['Balance vs colours', 'Trade-off.']],
      apps: [['Parallel graph algorithms', ''], ['Wireless scheduling', ''], ['Sparse solvers', ''], ['Register allocation', '']]
    },
    J: {
      defs: [['Independent set', `A set of vertices with ${kw('no two adjacent')}.`], ['Maximal IS', `Not a ${kw('subset')} of any larger independent set.`], ['Maximum IS', `An independent set of ${kw('largest size')}, α(G).`]],
      two: [['Relation between colouring and independent sets?', '<p>Each colour class is independent.</p>'], ['Maximal vs maximum?', '<p>Can’t extend vs largest; every maximum is maximal.</p>'], ['Why balanced colouring?', '<p>Classes are parallel batches; imbalance idles processors.</p>']],
      five: [['Describe Luby’s algorithm.', '<p>Priorities, local maxima, removal, O(lg n) rounds.</p>'], ['Show a maximal set that is not maximum.', '<p>Star centre.</p>']],
      ten: [['Discuss independent sets, their computation (sequential and parallel) and use in colouring for parallel computing.', '<p>Full answer.</p>']],
      numerical: [['α of a star with 6 leaves?', '<div class="calc"><span class="hl">6</span></div>'], ['α of the Petersen graph?', '<div class="calc"><span class="hl">4</span></div>']],
      marks: '<ul class="mb-0"><li>Definitions: 3.</li><li>Algorithms: 4.</li><li>Balanced colouring: 3.</li></ul>',
      keywords: ['independent set', 'maximal', 'maximum', 'independence number', 'colour class', 'greedy MIS', 'Luby', 'random priority', 'local maximum', 'rounds', 'Jones–Plassmann', 'balanced colouring', 'equitable colouring', 'vertex cover', 'clique']
    },
    K: [
      { t: 'mcq', q: 'In a valid colouring, the vertices of one colour form…', o: ['An independent set', 'A clique', 'A cycle', 'A spanning tree'], a: 0, why: 'No same-colour edges.', no: [null, 'Opposite.', 'No.', 'No.'] },
      { t: 'tf', q: 'True or false: every maximal independent set is a maximum independent set.', a: false, why: 'Star centre.' },
      { t: 'tf', q: 'True or false: every maximum independent set is maximal.', a: true, why: 'Cannot extend a largest set.' },
      { t: 'num', q: 'Size of a maximum independent set in a star with one centre and 8 leaves?', a: 8, tol: 0, why: 'All leaves.' },
      { t: 'mcq', q: 'Luby’s algorithm finds an MIS in…', o: ['O(lg n) rounds w.h.p.', 'n rounds', 'One round', 'Exponential time'], a: 0, why: 'Constant fraction removed.', no: [null, 'Sequential.', 'No.', 'Maximum IS.'] },
      { t: 'order', q: 'Order one Luby round.', o: ['Each live vertex draws a random priority', 'Vertices beating all live neighbours join S', 'Remove S and its neighbours', 'Repeat while vertices remain'], why: 'Algorithm.' },
      { t: 'match', q: 'Match the term.', o: [['Can’t add any vertex', 'Maximal'], ['Largest possible', 'Maximum'], ['Class sizes differ ≤ 1', 'Equitable colouring'], ['V − independent set', 'Vertex cover']], why: 'Definitions.' },
      { t: 'fill', q: 'Finding a maximum independent set is NP-____.', a: ['hard', 'complete'], why: 'Decision version NP-complete.' },
      { t: 'scn', q: 'Colour classes are batches of parallel updates; first-fit gives sizes 99, 85, 62, 35, 18, 1. Best improvement?', o: ['Balanced colouring with the same number of colours', 'Use more colours', 'Run sequentially', 'Remove edges'], a: 0, why: 'Equalise batches.', no: [null, 'More rounds.', 'No.', 'Changes the problem.'] },
      { t: 'mcq', q: 'If S is a maximal independent set, every vertex not in S…', o: ['Has at least one neighbour in S', 'Has no neighbour in S', 'Is isolated', 'Is in a clique'], a: 0, why: 'Otherwise add it.', no: [null, 'Then not maximal.', 'No.', 'No.'] }
    ],
    L: { scenario: 'Explain independent sets and their role in parallel colouring.', model: '<p>“An <b>independent set</b> has no two adjacent vertices; every <b>colour class</b> is one, so k-colouring partitions V into k independent sets. A <b>maximal</b> set cannot be extended (every outside vertex has a neighbour inside); a <b>maximum</b> set is largest, α(G). Every maximum set is maximal but not conversely — a star’s centre alone is maximal. Maximum IS is NP-hard; maximal is easy: a greedy scan in O(V + E), or in parallel with <b>Luby’s algorithm</b> — random priorities, local maxima join, remove them and their neighbours — in O(lg n) rounds. Peeling successive MIS sets colours the graph in parallel. Because colour classes become <b>parallel batches</b>, <b>balanced colouring</b> equalises class sizes without extra colours; equitable colouring makes sizes differ by at most one.”</p>', checklist: ['Definition', 'Colour classes', 'Maximal', 'Maximum', 'Star example', 'NP-hard', 'Greedy MIS', 'Luby', 'O(lg n) rounds', 'Peel colouring', 'Balanced colouring', 'Equitable'] },
    M: {
      myths: [['Maximal means maximum.', 'Star centre is maximal but tiny.', ''], ['Greedy finds the largest set.', 'Order-dependent.', ''], ['Fewest colours is always best.', 'Balance matters in parallel.', ''], ['Parallel MIS needs global coordination.', 'Local comparisons only.', ''], ['Independent sets are rare.', 'Every vertex alone is one.', '']],
      sheet: { def: 'Vertices with no two adjacent.', flow: 'priorities → local maxima join → remove S ∪ N(S) → repeat', points: ['Colour class = IS.', 'Maximal easy, maximum NP-hard.', 'Luby O(lg n) rounds.', 'Peel MIS to colour.', 'Balance class sizes.'], keywords: ['MIS', 'Luby', 'maximum', 'balanced'], formula: 'α(G) = |V| − τ(G)' }
    }
  });
})();
