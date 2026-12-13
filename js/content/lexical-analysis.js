/* VisualCS content — lexical analysis: regular expressions, Thompson NFA, subset construction, DFA minimisation and a maximal-munch scanner (sections A–M). Simulation: js/viz/lexical-analysis.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  /* ---------- regex parser: alt := cat ('|' cat)* ; cat := rep+ ; rep := atom [*+?]* ; atom := (alt) | [set] | \c | c ---------- */
  function parse(src) {
    let i = 0;
    const peek = () => src[i], eat = c => { if (src[i] !== c) throw new Error(`expected ${c} at ${i}`); i++; };
    function alt() { let a = cat(); while (peek() === '|') { i++; a = { t: 'alt', a, b: cat() }; } return a; }
    function cat() { let a = null; while (i < src.length && peek() !== '|' && peek() !== ')') { const r = rep(); a = a ? { t: 'cat', a, b: r } : r; } if (!a) throw new Error('empty'); return a; }
    function rep() { let a = atom(); while ('*+?'.includes(peek() || '#')) { const o = src[i++]; a = { t: o === '*' ? 'star' : o === '+' ? 'plus' : 'opt', a }; } return a; }
    function atom() {
      const c = src[i];
      if (c === '(') { i++; const a = alt(); eat(')'); return a; }
      if (c === '[') {
        i++; const parts = []; let lab = '';
        while (src[i] !== ']') { const x = src[i++]; if (src[i] === '-' && src[i + 1] !== ']') { const y = src[i + 1]; i += 2; parts.push([x, y]); lab += x + '-' + y; } else { parts.push([x, x]); lab += x; } }
        i++; return { t: 'set', label: lab, test: ch => parts.some(([a, b]) => ch >= a && ch <= b) };
      }
      if (c === '\\') { i += 2; const ch = src[i - 1]; return { t: 'chr', label: ch, test: x => x === ch }; }
      i++; return { t: 'chr', label: c, test: x => x === c };
    }
    const ast = alt(); if (i !== src.length) throw new Error('unexpected ' + src[i]); return ast;
  }

  /* ---------- Thompson construction (concatenation merges end/start states) ---------- */
  function thompson(src) {
    const ast = parse(src); let n = 0; const E = [], steps = [];
    const st = () => n++;
    function build(t) {
      if (t.t === 'chr' || t.t === 'set') { const s = st(), e = st(); E.push({ f: s, to: e, sym: t.label, test: t.test }); steps.push({ what: `symbol ${t.label}`, e: E.length }); return { s, e }; }
      if (t.t === 'cat') { const A = build(t.a), B = build(t.b); E.forEach(x => { if (x.f === B.s) x.f = A.e; if (x.to === B.s) x.to = A.e; }); B.s = -1; steps.push({ what: 'concatenate', e: E.length }); return { s: A.s, e: B.e }; }
      if (t.t === 'alt') { const s = st(), A = build(t.a), B = build(t.b), e = st(); E.push({ f: s, to: A.s }, { f: s, to: B.s }, { f: A.e, to: e }, { f: B.e, to: e }); steps.push({ what: 'union |', e: E.length }); return { s, e }; }
      const s = st(), A = build(t.a), e = st();
      E.push({ f: s, to: A.s }, { f: A.e, to: e });
      if (t.t === 'star' || t.t === 'plus') E.push({ f: A.e, to: A.s });
      if (t.t === 'star' || t.t === 'opt') E.push({ f: s, to: e });
      steps.push({ what: t.t === 'star' ? 'star *' : t.t === 'plus' ? 'plus +' : 'optional ?', e: E.length });
      return { s, e };
    }
    const F = build(ast);
    // renumber reachable states in BFS order from the start
    const order = [F.s], seen = new Set(order);
    for (let k = 0; k < order.length; k++) E.filter(x => x.f === order[k]).forEach(x => { if (!seen.has(x.to)) { seen.add(x.to); order.push(x.to); } });
    const id = new Map(order.map((s, k) => [s, k]));
    const edges = E.map(x => ({ f: id.get(x.f), to: id.get(x.to), sym: x.sym || null, test: x.test || null }));
    return { src, start: 0, accept: id.get(F.e), n: order.length, edges, steps };
  }
  function closure(N, set) { const out = new Set(set), stack = [...set]; while (stack.length) { const s = stack.pop(); N.edges.forEach(x => { if (x.f === s && x.sym === null && !out.has(x.to)) { out.add(x.to); stack.push(x.to); } }); } return [...out].sort((a, b) => a - b); }
  function move(N, set, ch) { const out = new Set(); set.forEach(s => N.edges.forEach(x => { if (x.f === s && x.sym !== null && x.test(ch)) out.add(x.to); })); return [...out]; }
  const alphabet = N => [...new Set(N.edges.filter(x => x.sym !== null).map(x => x.sym))].sort();
  function runNFA(N, str) { let cur = closure(N, [N.start]); const tr = [{ ch: '', set: cur }]; for (const ch of str) { cur = closure(N, move(N, cur, ch)); tr.push({ ch, set: cur }); } return { trace: tr, accept: cur.includes(N.accept) }; }

  /* ---------- subset construction ---------- */
  function subset(N) {
    const sig = [...alphabet(N)], key = s => s.join(','), names = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const start = closure(N, [N.start]), states = [{ name: 'A', set: start, trans: {} }], idx = { [key(start)]: 0 }, rows = [];
    for (let k = 0; k < states.length; k++) {
      const S = states[k];
      sig.forEach(a => {
        const mv = move(N, S.set, a); if (!mv.length) { S.trans[a] = null; return; }
        const T = closure(N, mv), kk = key(T); let created = false;
        if (idx[kk] == null) { idx[kk] = states.length; states.push({ name: names[states.length], set: T, trans: {} }); created = true; }
        S.trans[a] = states[idx[kk]].name; rows.push({ from: S.name, a, move: mv.sort((x, y) => x - y), to: S.trans[a], set: T, isNew: created });
      });
    }
    states.forEach(S => { S.accept = S.set.includes(N.accept); });
    return { sig, states, start: 'A', rows };
  }
  /** Moore partition refinement. */
  function minimise(D) {
    const names = D.states.map(s => s.name), by = Object.fromEntries(D.states.map(s => [s.name, s]));
    let part = Object.fromEntries(names.map(n => [n, by[n].accept ? 1 : 0])); const rounds = [{ ...part }];
    for (;;) {
      const sigOf = n => part[n] + '|' + D.sig.map(a => (by[n].trans[a] ? part[by[n].trans[a]] : '-')).join(',');
      const ids = {}, next = {}; names.forEach(n => { const s = sigOf(n); if (ids[s] == null) ids[s] = Object.keys(ids).length; next[n] = ids[s]; });
      const changed = new Set(Object.values(next)).size !== new Set(Object.values(part)).size; part = next; if (!changed) break; rounds.push({ ...part });
    }
    const groups = {}; names.forEach(n => { (groups[part[n]] = groups[part[n]] || []).push(n); });
    const G = Object.values(groups).sort((a, b) => names.indexOf(a[0]) - names.indexOf(b[0])), gName = n => G.find(g => g.includes(n)).join('');
    const states = G.map(g => ({ name: g.join(''), members: g, accept: by[g[0]].accept, trans: Object.fromEntries(D.sig.map(a => [a, by[g[0]].trans[a] ? gName(by[g[0]].trans[a]) : null])) }));
    return { rounds, groups: G, dfa: { sig: D.sig, states, start: gName(D.start) } };
  }
  function runDFA(D, str) { const by = Object.fromEntries(D.states.map(s => [s.name, s])); let cur = D.start; const path = [cur]; for (const ch of str) { cur = cur && by[cur].trans[ch] != null ? by[cur].trans[ch] : null; path.push(cur); if (!cur) break; } return { path, accept: !!(cur && by[cur].accept && path.length === str.length + 1) }; }

  /* ---------- scanner: combined NFA with priorities, maximal munch ---------- */
  const TOKENS = [['KEYWORD', 'if|then|else|while|do'], ['ID', '[a-z][a-z0-9]*'], ['INT', '[0-9]+'], ['ASSIGN', ':='], ['RELOP', '<=|<|='], ['OP', '[+*-]'], ['SEMI', ';'], ['LPAREN', '\\('], ['RPAREN', '\\)'], ['WS', ' +']];
  function scanner(spec = TOKENS) {
    const parts = spec.map(([name, re]) => ({ name, N: thompson(re) }));
    return {
      parts,
      next(src, pos) {
        let sets = parts.map(p => closure(p.N, [p.N.start])), best = null; const steps = [];
        for (let j = pos; j <= src.length; j++) {
          const acc = parts.findIndex((p, k) => sets[k].includes(p.N.accept));
          if (acc >= 0 && j > pos) best = { end: j, tok: parts[acc].name, rule: acc };
          steps.push({ j, alive: sets.map(s => s.length > 0), acc });
          if (j === src.length || sets.every(s => !s.length)) break;
          sets = sets.map((s, k) => closure(parts[k].N, move(parts[k].N, s, src[j])));
          if (sets.every(s => !s.length)) { steps.push({ j: j + 1, alive: sets.map(() => false), acc: -1 }); break; }
        }
        return { best, steps };
      },
      scan(src) { const out = []; let pos = 0; while (pos < src.length) { const r = this.next(src, pos); if (!r.best) { out.push({ tok: 'ERROR', lex: src[pos], pos, end: pos + 1, steps: r.steps }); pos++; continue; } out.push({ tok: r.best.tok, lex: src.slice(pos, r.best.end), pos, end: r.best.end, steps: r.steps, rule: r.best.rule }); pos = r.best.end; } return out; }
    };
  }
  const PRESETS = { abb: { name: '(a|b)*abb', re: '(a|b)*abb', input: 'babb' }, prefix: { name: 'ab|ac', re: 'ab|ac', input: 'ac' }, third: { name: '(a|b)*a(a|b)', re: '(a|b)*a(a|b)', input: 'bab' }, num: { name: 'b+(ab)?', re: 'b+(ab)?', input: 'bbab' } };
  const SOURCE = 'if x<=10 then y:=x1+42;';
  VCS.lex = { parse, thompson, closure, move, alphabet, runNFA, subset, minimise, runDFA, TOKENS, scanner, PRESETS, SOURCE };

  VCS.defineTopic('lexical-analysis', {
    tagline: 'The first phase of every compiler turns a stream of characters into <b>tokens</b>. Write each token as a <b>regular expression</b>, build a <b>Thompson NFA</b>, convert it to a <b>DFA</b> with the subset construction, <b>minimise</b> it, and scan with <b>maximal munch</b> — exactly what lex/flex generate for you.',
    A: {
      what: 'A lexical analyser (scanner) reads source characters and groups them into tokens such as keywords, identifiers, numbers and operators, discarding white space and comments. Each token class is specified by a regular expression. Regular expressions are converted mechanically into finite automata: Thompson’s construction builds an ε-NFA with one start and one accept state per sub-expression; the subset construction turns it into a DFA whose states are ε-closed sets of NFA states; Moore’s partition refinement merges equivalent DFA states to give the minimal DFA. The scanner runs the combined automaton from the current position, remembers the last accepting position (maximal munch: the longest possible lexeme wins), resolves ties by rule order (keywords before identifiers), emits the token and restarts.',
      why: 'Scanning is where a compiler first meets real text; it must be fast (it touches every character) and precise. Understanding the regex → NFA → DFA pipeline explains how lexer generators work, why some patterns blow up in size, why “<=” is one token and “iffy” is an identifier, and how regular expressions in every editor and language are implemented.',
      problem: 'Split a character stream into the longest valid tokens, deterministically and in linear time.',
      where: 'Compilers and interpreters, lexer generators (lex, flex, ANTLR lexers), syntax highlighters, regex engines, input validation, network protocol parsers.',
      happens: 'Token regexes → Thompson NFA (per token, joined by a new start) → subset construction → (minimise) → scan: run DFA, remember last accept, emit longest match, restart.',
      model: '<b>A ticket barrier with a memory:</b> the scanner walks forward through the characters like a turnstile that keeps track of every pattern still possible. Each time some pattern is complete it notes “I could stop here”; it keeps going while any pattern is still alive, then goes back to the last good stopping point and issues that ticket.',
      outcomes: ['Write token classes as regular expressions.', 'Build a Thompson NFA for a regex.', 'Compute ε-closures and apply the subset construction.', 'Minimise a DFA by partition refinement.', 'Explain maximal munch and rule priority.', 'Trace a scanner over a line of code.']
    },
    B: {
      title: 'Scanning one line of code',
      story: `The line <code>${SOURCE}</code> reaches the scanner. At “if” both the keyword and identifier patterns accept after two characters; the space kills both, so the scanner emits the earlier rule, KEYWORD. At “<=” the RELOP pattern accepts after “<” but is still alive, and accepts again after “=”; the longest match wins, so one token “<=” is emitted rather than “<” then “=”. “x1” becomes a single identifier rather than “x” followed by the number 1, for the same reason. Every decision is made by running automata that were generated mechanically from the regular expressions.`,
      life: [['🎫', 'Ticket barrier that remembers', 'Last accepting position.'], ['🔤', 'Reading words in a sentence', 'Longest meaningful chunk.'], ['🧩', 'Jigsaw edge pieces first', 'Rule priority.'], ['📞', 'Phone menu', 'States and transitions.'], ['🔍', 'Find-in-editor regex', 'Same automata.']],
      tech: [['Token', 'Category + lexeme', ''], ['Regular expression', 'Token pattern', ''], ['NFA', 'Many possible states at once', ''], ['DFA', 'Exactly one state', ''], ['Maximal munch', 'Longest match wins', '']],
      map: [['Barrier state', 'DFA state', ''], ['“Could stop here”', 'Accepting state', ''], ['Going back to it', 'Retract to last accept', ''], ['Ticket', 'Token', '']],
      reality: 'Real scanners also track line/column positions, handle comments and string escapes, and use tables compressed for cache efficiency. Some languages need context (Python indentation, C’s typedef names) that pure regular expressions cannot express; the scanner then gets help from the parser.'
    },
    C: {
      intro: 'Regular expression → ε-NFA → DFA → minimal DFA → scanner.',
      math: `<div class="formula">ε-closure(T) = states reachable from T by ε-edges only &nbsp;&nbsp; DFA state = ε-closure(move(S, a))</div>
        <div class="formula" style="font-size:1rem">Thompson: ≤ 2·|r| states &nbsp;&nbsp; subset construction: up to 2<sup>n</sup> DFA states &nbsp;&nbsp; scanning: O(length of input)</div>`,
      diagram: {
        w: 1100, h: 200, title: 'The lexer-generator pipeline', desc: 'Each token regex becomes an NFA by Thompson’s rules; the subset construction removes nondeterminism; minimisation merges equivalent states; the scanner runs the DFA with maximal munch.',
        nodes: [['re', 10, 70, 160, 60, 'Regexes', 'one per token', 'slate'], ['nfa', 210, 70, 170, 60, 'Thompson NFA', 'ε-edges', 'blue'], ['dfa', 420, 70, 170, 60, 'Subset construction', 'DFA', 'purple'], ['min', 630, 70, 170, 60, 'Minimise', 'Moore refinement', 'amber'], ['sc', 840, 70, 240, 60, 'Scanner loop', 'maximal munch → tokens', 'green']],
        edges: [['re', 'nfa', ''], ['nfa', 'dfa', ''], ['dfa', 'min', ''], ['min', 'sc', '']]
      },
      legend: [['blue', 'Nondeterministic'], ['purple', 'Deterministic'], ['green', 'Runs on input']]
    },
    D: {
      intro: 'Pick a regular expression and watch every step: Thompson’s construction draws the ε-NFA piece by piece, the NFA runs on a test string with its set of live states, the subset construction builds the DFA row by row, Moore’s refinement merges equivalent states, and a scanner tokenises a line of code with maximal munch.',
      whatif: 'Try (a|b)*a(a|b): “the second-to-last symbol is a” — the DFA needs 4 states, and for the k-th-to-last symbol it needs 2^k. Try ab|ac: the DFA shares the common prefix. Edit the test string to see accept vs reject.',
      reality: 'All automata are generated live by the code from the regex you choose; the scanner runs one Thompson NFA per token rule in parallel, exactly as a lexer generator’s combined automaton would.'
    },
    E: [
      ['Thompson NFA', 'One fragment per symbol, union, concatenation and star.', 'Regex → automaton.', 'ε-NFA', 'Regex', 'NFA', 'Run it.'],
      ['Run the NFA', 'Track the ε-closed set of live states.', 'Nondeterminism in practice.', 'ε-closure', 'NFA, input', 'Accept/reject', 'Determinise.'],
      ['Subset construction', 'Each DFA state = a set of NFA states.', 'One state at a time.', 'Determinisation', 'NFA', 'DFA', 'Run it.'],
      ['Run the DFA', 'One transition per character.', 'Linear-time matching.', 'DFA', 'DFA, input', 'Path', 'Shrink it.'],
      ['Minimise', 'Split groups until behaviour is consistent.', 'Fewest states.', 'Partition refinement', 'DFA', 'Minimal DFA', 'Scan.'],
      ['Scanner', 'Longest match, rule priority, restart.', 'Tokens for the parser.', 'Maximal munch', 'Source text', 'Token stream', 'Parse.']
    ],
    F: [
      { term: 'Token, lexeme, pattern', alias: ['token', 'lexeme', 'pattern', 'scanner', 'lexer', 'lexical analyser', 'lexical analyzer', 'tokenizer', 'lexical analysis'], def: 'A token is a category (ID, INT); the lexeme is the actual text (“x1”); the pattern (regex) describes all lexemes of the token.', purpose: 'Give the parser a clean symbol stream.', how: 'Scanner groups characters.', example: '“x1” → ⟨ID, x1⟩.', related: 'Parser', deep: '<p>Tokens usually carry attributes such as the value of a number or a symbol-table pointer.</p>' },
      { term: 'Regular expression', alias: ['regular expression', 'regex', 'regexp', 'kleene star', 'union', 'concatenation', 'regular language'], def: 'Built from symbols with union (|), concatenation and Kleene star (*); + and ? are shorthands.', purpose: 'Describe token sets.', how: 'Compile to automata.', example: '[a-z][a-z0-9]* for identifiers.', related: 'Finite automata', deep: '<p>Regular expressions, NFAs and DFAs describe exactly the regular languages (Kleene’s theorem).</p>' },
      { term: 'NFA and ε-closure', alias: ['nfa', 'nondeterministic finite automaton', 'epsilon closure', 'ε-closure', 'thompson construction', 'epsilon transition'], def: 'An NFA may have several transitions on a symbol and ε-moves; ε-closure(T) is everything reachable by ε-moves.', purpose: 'Easy to build from a regex.', how: 'Thompson: fragments with single start/accept.', example: '(a|b)*abb → 11-state NFA.', related: 'Subset construction', deep: '<p>Simulating an NFA costs O(n·m) for input length n and m states.</p>' },
      { term: 'DFA and subset construction', alias: ['dfa', 'deterministic finite automaton', 'subset construction', 'powerset construction', 'determinisation', 'state explosion'], def: 'A DFA has exactly one move per symbol; the subset construction creates one DFA state per reachable set of NFA states.', purpose: 'Linear-time matching.', how: 'Worklist over ε-closed sets.', example: '(a|b)*abb → 5 DFA states.', related: 'Minimisation', deep: '<p>Worst case 2^n states, e.g. “k-th symbol from the end is a”.</p>' },
      { term: 'DFA minimisation', alias: ['minimisation', 'minimization', 'minimal dfa', 'partition refinement', 'equivalent states', 'hopcroft', 'moore algorithm'], def: 'Merge states that no input string can tell apart, by repeatedly splitting groups whose members go to different groups.', purpose: 'Smallest automaton, unique up to renaming.', how: 'Start {accepting}, {non-accepting}; refine.', example: 'States A and C of (a|b)*abb merge.', related: 'Myhill–Nerode', deep: '<p>Hopcroft’s algorithm does it in O(n log n).</p>' },
      { term: 'Maximal munch', alias: ['maximal munch', 'longest match', 'rule priority', 'lookahead', 'retract', 'longest prefix'], def: 'Take the longest prefix that matches any token; on equal length prefer the earlier rule.', purpose: 'Unambiguous tokenisation.', how: 'Remember last accept; stop when all patterns die.', example: '“<=” is one RELOP; “then” is KEYWORD not ID.', related: 'Scanner', deep: '<p>Pathological rule sets can force quadratic rescanning; real lexers bound lookahead.</p>' }
    ],
    G: function () {
      const L = VCS.lex, N = L.thompson('(a|b)*abb'), D = L.subset(N), Mn = L.minimise(D), R = L.runDFA(D, 'babb'), toks = L.scanner().scan(SOURCE).filter(t => t.tok !== 'WS');
      const fmt = s => '{' + s.join(',') + '}';
      return {
        intro: 'Regex (a|b)*abb over {a, b}, test string “babb”, then a scanner over one line of code.',
        steps: [
          ['Thompson NFA', `<div class="calc">${N.n} states, start 0, accept ${N.accept}, ${N.edges.length} edges (${N.edges.filter(e => e.sym === null).length} ε-edges)</div>`],
          ['Start state', `<div class="calc">A = ε-closure({0}) = ${fmt(D.states[0].set)}</div>`],
          ['Subset construction', `<div class="calc">${D.states.map(s => `${s.name} = ${fmt(s.set)}  a→${s.trans.a}  b→${s.trans.b}${s.accept ? '  (accept)' : ''}`).join('\n')}</div>`],
          ['Minimise', `<div class="calc">rounds: ${Mn.rounds.length}; groups ${Mn.groups.map(g => '{' + g.join(',') + '}').join(' ')} → ${Mn.dfa.states.length} states</div>`],
          ['Run on “babb”', `<div class="calc">${R.path.join(' → ')} : <span class="hl">${R.accept ? 'accept' : 'reject'}</span></div>`],
          ['Scan the line', `<div class="calc">${toks.map(t => `⟨${t.tok}, ${t.lex}⟩`).join(' ')}</div>`]
        ],
        result: `<p>${D.states.length} DFA states, minimised to ${Mn.dfa.states.length}. The scanner produced ${toks.length} tokens; “<=”, “x1” and “42” each came out whole thanks to maximal munch.</p>`,
        interpret: 'States A and C behave identically (both mean “no progress towards abb”), so minimisation merges them.',
        tryit: ['Scan “iffy:=if1” with the same rules.', '<div class="calc">⟨ID, iffy⟩ ⟨ASSIGN, :=⟩ ⟨ID, if1⟩ — longest match beats the keyword rule</div>']
      };
    },
    H: {
      tables: [
        { title: 'NFA vs DFA', head: ['', 'NFA (Thompson)', 'DFA'], rows: [['Moves per symbol', 'Zero, one or many; ε-moves', 'Exactly one (or dead)'], ['Size from regex r', 'O(|r|)', 'Up to 2^O(|r|)'], ['Matching time', 'O(n·m)', 'O(n)'], ['Built by', 'Thompson’s rules', 'Subset construction'], ['Used in', 'Backtracking-free regex engines', 'Lexer generators']] },
        { title: 'Scanner design choices', head: ['Choice', 'Effect'], rows: [['Maximal munch', '“<=” is one token'], ['Rule order', 'Keywords before identifiers'], ['Keyword table instead of rules', 'Smaller DFA: scan ID, then look up'], ['Skip WS/comments', 'Parser never sees them']] }
      ],
      choose: { options: ['Thompson NFA simulation', 'Precomputed DFA', 'Backtracking matcher'], questions: [['Lexer generator for a compiler, compiled once and run on millions of lines', [1, 3, 0], [0, 1, 0], 'Fast tables.'], ['A one-off regex search typed by a user in an editor', [3, 1, 1], [1, 0, 0], 'No DFA build cost, still linear.'], ['Patterns with back-references like (a+)\\1', [0, 0, 3], [0, 0, 1], 'Not regular.']] }
    },
    I: {
      adv: [['Linear-time scanning', 'One move per character.'], ['Generated automatically', 'From regexes.'], ['Precise specification', 'Regular languages.'], ['Minimal DFAs are unique', 'Easy to compare.']],
      dis: [['State explosion', 'Subset construction can blow up.'], ['No nesting', 'Cannot match balanced brackets.'], ['Lookahead tricks needed', 'For some languages.']],
      lim: [['Regular only', 'Counting needs a parser.'], ['Context-sensitive tokens', 'Need parser feedback.'], ['Unicode', 'Large alphabets need classes.']],
      apps: [['Compilers and interpreters', ''], ['Syntax highlighting', ''], ['Regex engines', ''], ['Protocol and log parsing', '']]
    },
    J: {
      defs: [['Token', `${kw('Category')} of lexemes passed to the parser.`], ['ε-closure', `States reachable by ${kw('ε-moves')} alone.`], ['Maximal munch', `Choose the ${kw('longest')} matching prefix.`]],
      two: [['Why convert an NFA to a DFA?', `<p>A DFA has ${kw('one state')} at a time → O(n) scanning.</p>`], ['How are keyword/identifier conflicts resolved?', `<p>${kw('Rule priority')} on equal length.</p>`], ['What does minimisation preserve?', `<p>The ${kw('language')} accepted.</p>`]],
      five: [['Construct the Thompson NFA for (a|b)*b.', '<p>Union fragment, star wrapper, concatenate b.</p>'], ['Apply the subset construction to a small NFA and draw the DFA.', '<p>ε-closures and moves table.</p>']],
      ten: [['Describe the full pipeline from token regular expressions to a working scanner, with an example of maximal munch and rule priority.', '<p>Thompson, subset, minimise, scanner loop, example tokens.</p>']],
      numerical: [['Thompson NFA for “ab” with merged concatenation: how many states?', '<div class="calc"><span class="hl">3</span></div>'], ['Worst-case DFA states for an NFA with 4 states?', '<div class="calc">2⁴ = <span class="hl">16</span></div>']],
      marks: '<ul class="mb-0"><li>Regex/NFA: 3.</li><li>Subset construction: 3.</li><li>Minimisation: 2.</li><li>Scanner: 2.</li></ul>',
      keywords: ['token', 'lexeme', 'regex', 'Thompson', 'ε-closure', 'subset construction', 'DFA', 'minimisation', 'maximal munch', 'priority']
    },
    K: [
      { t: 'mcq', q: 'The subset construction converts…', o: ['DFA → regex', 'NFA → DFA', 'CFG → PDA', 'DFA → minimal DFA'], a: 1, why: 'Determinisation.', no: ['Other direction.', null, 'Parsing.', 'Minimisation.'] },
      { t: 'tf', q: 'True or false: with maximal munch, the input “<=” is scanned as the two tokens “<” and “=”.', a: false, why: 'Longest match: one token.' },
      { t: 'num', q: 'An NFA has 5 states. What is the maximum number of DFA states the subset construction can produce (including the empty set)?', a: 32, tol: 0, why: '2⁵.' },
      { t: 'mcq', q: 'ε-closure({s}) contains…', o: ['Only s', 's and all states reachable from s by ε-moves', 'All states reachable on any symbol', 'Accepting states only'], a: 1, why: 'Definition.', no: ['Too small.', null, 'Too big.', 'No.'] },
      { t: 'scn', q: 'Both the KEYWORD rule (listed first) and the ID rule match “then” with the same length. The scanner emits…', o: ['ID', 'KEYWORD', 'Both', 'An error'], a: 1, why: 'Earlier rule wins ties.', no: ['Lower priority.', null, 'One token.', 'Valid.'] },
      { t: 'fill', q: 'Merging DFA states that no input can distinguish is called ____.', a: ['minimisation', 'minimization', 'dfa minimisation', 'dfa minimization'], why: 'Minimisation.' },
      { t: 'num', q: 'How many tokens (ignoring white space) does “x:=x+1;” produce with ID, ASSIGN, OP, INT, SEMI rules?', a: 6, tol: 0, why: 'x := x + 1 ;' },
      { t: 'mcq', q: 'Which language cannot be described by a regular expression?', o: ['Identifiers', 'Integers', 'Balanced parentheses', 'Keywords'], a: 2, why: 'Needs a stack.', no: ['Regular.', 'Regular.', null, 'Regular.'] },
      { t: 'order', q: 'Order the lexer-generator pipeline.', o: ['Write token regexes', 'Thompson construction (NFA)', 'Subset construction (DFA)', 'Minimise and scan with maximal munch'], why: 'Pipeline.' },
      { t: 'match', q: 'Match.', o: [['Thompson', 'Regex → ε-NFA'], ['Subset construction', 'NFA → DFA'], ['Moore refinement', 'DFA → minimal DFA'], ['Maximal munch', 'Longest token wins']], why: 'Steps.' },
      { t: 'tf', q: 'True or false: a DFA processes each input character in constant time.', a: true, why: 'One table lookup.' }
    ],
    L: { scenario: 'Explain how a lexer generator turns token definitions into a scanner, and why “iffy” is an identifier while “if” is a keyword.', model: '<p>“Each token is a <b>regular expression</b>. <b>Thompson’s construction</b> builds an ε-NFA for each, joined by a new start state. The <b>subset construction</b> computes ε-closures and moves to make a <b>DFA</b>, which is then <b>minimised</b> by partition refinement. The scanner runs the DFA, remembering the last accepting position, and emits the <b>longest match</b>; for “iffy” the ID pattern still accepts after four letters, so ID wins. For “if” followed by a space, KEYWORD and ID tie on length and the <b>earlier rule</b> — KEYWORD — wins.”</p>', checklist: ['Regex per token', 'Thompson NFA', 'Subset construction', 'Minimisation', 'Maximal munch', 'Rule priority'] },
    M: {
      myths: [['NFAs are more powerful than DFAs.', 'Same languages; DFAs may be bigger.', ''], ['Scanners need backtracking parsers.', 'They need only last-accept bookkeeping.', ''], ['Regex engines in all languages are DFAs.', 'Many backtrack (and can be exponential).', ''], ['Keywords must be separate regex rules.', 'Often scanned as IDs and looked up.', ''], ['Minimisation changes the language.', 'It preserves it.', '']],
      sheet: { def: 'Scanner = DFA built from token regexes, run with maximal munch.', flow: 'regex → Thompson NFA → subset DFA → minimise → scan', points: ['ε-closure then move.', 'DFA state = set of NFA states.', 'Worst case 2^n.', 'Longest match, then rule order.', 'O(n) scanning.'], keywords: ['token', 'NFA', 'DFA', 'ε-closure', 'maximal munch'], formula: 'D(S, a) = ε-closure(move(S, a))' }
    }
  });
})();
