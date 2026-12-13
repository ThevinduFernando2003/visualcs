/* VisualCS content — context-free grammars: derivations, parse trees, ambiguity, precedence/associativity, grammar reduction and transduction (sections A–M). Simulation: js/viz/cfg-derivations.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const isNT = s => /^[A-Z][A-Za-z']*$/.test(s);
  /** Grammar text: one rule per line, "A -> x y | z". Symbols separated by spaces. */
  function grammar(text) {
    const rules = [];
    text.trim().split('\n').forEach(line => { const [l, r] = line.split('->').map(s => s.trim()); r.split('|').forEach(alt => rules.push([l, alt.trim() === 'ε' ? [] : alt.trim().split(/\s+/)])); });
    const nts = [...new Set(rules.map(r => r[0]))], terms = [...new Set(rules.flatMap(r => r[1]).filter(s => !isNT(s)))];
    return { rules, start: rules[0][0], nts, terms };
  }
  const G = {
    ambiguous: grammar('E -> E + E | E * E | ( E ) | i'),
    layered: grammar('E -> E + T | T\nT -> T * F | F\nF -> ( E ) | i'),
    rightassoc: grammar('E -> T + E | T\nT -> F * T | F\nF -> ( E ) | i')
  };
  const tokens = s => s.replace(/\s+/g, '').split('');
  /** All parse trees of tokens[i..j) for symbol X (memoised; no ε-rules; capped). */
  function parseAll(g, toks, cap = 12) {
    const memo = new Map();
    function P(X, i, j) {
      const key = X + ':' + i + ':' + j; if (memo.has(key)) return memo.get(key); memo.set(key, []);
      if (!isNT(X)) { const r = j === i + 1 && toks[i] === X ? [{ label: X, kids: [] }] : []; memo.set(key, r); return r; }
      const out = [];
      g.rules.filter(r => r[0] === X).forEach(([, rhs]) => {
        (function split(k, pos, acc) {
          if (out.length >= cap) return;
          if (k === rhs.length) { if (pos === j) out.push({ label: X, kids: acc.slice(), rule: rhs.join(' ') }); return; }
          const remaining = rhs.length - k - 1;
          for (let m = pos + 1; m <= j - remaining; m++) { const sub = P(rhs[k], pos, m); for (const t of sub) { split(k + 1, m, [...acc, t]); if (out.length >= cap) return; } }
        })(0, i, []);
      });
      memo.set(key, out); return out;
    }
    return P(g.start, 0, toks.length);
  }
  /** Sentential forms of the leftmost (or rightmost) derivation that builds tree t; also expansion order. */
  function derivation(t, rightmost = false) {
    let form = [{ sym: t.label, node: t }]; const forms = [form.map(x => x.sym).join(' ')], order = [];
    for (;;) {
      const idxs = form.map((x, k) => (isNT(x.sym) ? k : -1)).filter(k => k >= 0); if (!idxs.length) break;
      const k = rightmost ? idxs[idxs.length - 1] : idxs[0], nd = form[k].node; order.push(nd);
      form = [...form.slice(0, k), ...nd.kids.map(c => ({ sym: c.label, node: c })), ...form.slice(k + 1)];
      forms.push(form.map(x => x.sym).join(' ') || 'ε'); if (forms.length > 60) break;
    }
    return { forms, order };
  }
  /** Evaluate an expression tree with i-values assigned left to right. */
  function evaluate(t, vals) {
    let n = 0; const go = x => {
      if (!x.kids.length) return x.label === 'i' ? vals[n++ % vals.length] : null;
      const k = x.kids.map(go);
      if (x.kids.length === 1) return k[0]; if (x.kids[0].label === '(') return k[1];
      const op = x.kids[1].label; return op === '+' ? k[0] + k[2] : op === '*' ? k[0] * k[2] : op === '-' ? k[0] - k[2] : k[0];
    };
    return go(t);
  }
  /** String-to-string transduction: postfix output. */
  function postfix(t) { if (!t.kids.length) return ['(', ')'].includes(t.label) ? [] : [t.label]; if (t.kids.length === 3 && t.kids[0].label !== '(') return [...postfix(t.kids[0]), ...postfix(t.kids[2]), t.kids[1].label]; return t.kids.flatMap(postfix); }
  /** String-to-tree transduction: AST without chain rules and parentheses. */
  function ast(t) { if (!t.kids.length) return { label: t.label, kids: [] }; if (t.kids.length === 1) return ast(t.kids[0]); if (t.kids[0].label === '(') return ast(t.kids[1]); return { label: t.kids[1].label, kids: [ast(t.kids[0]), ast(t.kids[2])] }; }
  const count = t => 1 + t.kids.reduce((a, c) => a + count(c), 0);
  /** Grammar reduction: terminable then generable, with traces. */
  const REDUCE = grammar("S -> a A | B | a C\nA -> a A | b\nB -> b B\nC -> c D | c\nD -> d\nE -> e A");
  function reduce(g) {
    const term = [], tTrace = []; let changed = true;
    while (changed) { changed = false; g.rules.forEach(([A, rhs]) => { if (!term.includes(A) && rhs.every(s => !isNT(s) || term.includes(s))) { term.push(A); tTrace.push({ A, rhs: rhs.join(' ') }); changed = true; } }); }
    const r1 = g.rules.filter(([A, rhs]) => term.includes(A) && rhs.every(s => !isNT(s) || term.includes(s)));
    const gen = [g.start], gTrace = [{ A: g.start, from: '' }]; changed = true;
    while (changed) { changed = false; r1.forEach(([A, rhs]) => { if (gen.includes(A)) rhs.filter(isNT).forEach(B => { if (!gen.includes(B)) { gen.push(B); gTrace.push({ A: B, from: A }); changed = true; } }); }); }
    const r2 = r1.filter(([A]) => gen.includes(A));
    return { term, tTrace, notTerm: g.nts.filter(n => !term.includes(n)), r1, gen, gTrace, notGen: g.nts.filter(n => term.includes(n) && !gen.includes(n)), r2 };
  }
  const show = g => g.nts.map(A => `${A} → ${g.rules.filter(r => r[0] === A).map(r => r[1].join(' ') || 'ε').join(' | ')}`);
  VCS.cfg = { isNT, grammar, G, tokens, parseAll, derivation, evaluate, postfix, ast, count, REDUCE, reduce, show };

  VCS.defineTopic('cfg-derivations', {
    tagline: 'A <b>context-free grammar</b> says which token sequences are programs. Derive a sentence <b>leftmost</b> and <b>rightmost</b>, grow its <b>parse tree</b>, catch an <b>ambiguous</b> grammar giving two trees (and two answers!), fix it with <b>precedence layers</b>, remove useless symbols by <b>grammar reduction</b>, and translate trees with <b>transduction grammars</b>.',
    A: {
      what: 'A context-free grammar G = (N, T, P, S) has nonterminals N, terminals T (tokens), productions A → α with a single nonterminal on the left, and a start symbol S. A derivation rewrites one nonterminal at a time: leftmost derivations always rewrite the leftmost nonterminal, rightmost derivations the rightmost. A parse (derivation) tree records which production expanded each nonterminal, independent of order; its leaves read left to right give the sentence. A grammar is ambiguous if some sentence has two different parse trees (equivalently two leftmost derivations) — e.g. E → E + E | E * E | i lets i + i * i group either way. Ambiguity is undecidable in general, but expression grammars are fixed by layering nonterminals by precedence (E, T, F) and choosing left recursion for left associativity. A grammar is reduced when every nonterminal is terminable (derives some terminal string) and generable (reachable from S). A transduction grammar attaches an output (string or tree) to each production, producing postfix code or an abstract syntax tree as the input is derived.',
      why: 'Grammars are the specification of every programming language’s syntax and the input to every parser generator. Ambiguity means the same program could mean two things; precedence and associativity decisions live in the grammar’s shape. Reduction removes dead rules before building parse tables, and transduction is the bridge from syntax to trees and code.',
      problem: 'Specify a language’s syntax precisely and unambiguously, and give each sentence a unique structure that determines its meaning.',
      where: 'Language reference manuals (BNF/EBNF), parser generators (yacc, bison, ANTLR), data formats (JSON grammar), query languages, configuration languages, natural-language processing.',
      happens: 'Write productions → derive sentences (leftmost/rightmost) → draw parse trees → check for ambiguity → restructure for precedence/associativity → reduce useless symbols → attach translations.',
      model: '<b>Recipe card expansion:</b> “Meal → Starter Main Dessert”, “Main → Pasta | Curry”… You keep replacing a category by one of its options until only actual dishes remain. Doing the leftmost category first or the rightmost first gives different step orders but the same final menu tree — unless a card is worded so a dish can be explained in two different ways, which is ambiguity.',
      outcomes: ['Define a CFG and its language.', 'Write leftmost and rightmost derivations.', 'Draw parse trees and relate them to derivations.', 'Show a grammar is ambiguous and remove the ambiguity with precedence layers.', 'Reduce a grammar (terminable, generable).', 'Use a transduction grammar to produce postfix or an AST.']
    },
    B: {
      title: 'Two meanings for 2 + 3 * 4',
      story: 'A calculator uses the grammar E → E + E | E * E | ( E ) | i. Reading “2 + 3 * 4”, the parser can build a tree with + at the root (2 + (3·4) = 14) or with * at the root ((2 + 3)·4 = 20). Both trees are legal, so the grammar is ambiguous and the answer depends on which one the parser happens to find. Rewriting the grammar in layers — E for sums of terms, T for products of factors, F for atoms — leaves exactly one tree, with * deeper than +, so multiplication binds tighter. Left recursion (E → E + T) makes 2 − 3 − 4 group as (2 − 3) − 4. The same tree, traversed with a transduction grammar, prints postfix “2 3 4 * +” or builds a compact abstract syntax tree.',
      life: [['🍽️', 'Expanding a menu card', 'Rewrite categories.'], ['📐', 'Order of operations at school', 'Precedence layers.'], ['🗣️', '“I saw the man with the telescope”', 'Ambiguity.'], ['🧾', 'Form with nested sections', 'Parse tree.'], ['🔁', 'Translating while reading', 'Transduction.']],
      tech: [['Production', 'A → α', ''], ['Derivation', 'Sequence of rewrites', ''], ['Parse tree', 'Structure, order-free', ''], ['Ambiguity', 'Two trees, one sentence', ''], ['Transduction', 'Output per rule', '']],
      map: [['Category', 'Nonterminal', ''], ['Dish', 'Terminal', ''], ['Menu card', 'Grammar', ''], ['Two explanations', 'Ambiguous', '']],
      reality: 'Real language grammars are hundreds of productions, often written in EBNF and left slightly ambiguous (dangling else) with disambiguation rules given separately to the parser generator.'
    },
    C: {
      intro: 'Grammar, derivation, tree, meaning.',
      math: `<div class="formula">G = (N, T, P, S) &nbsp;&nbsp; αAβ ⇒ αγβ if A → γ ∈ P &nbsp;&nbsp; L(G) = { w ∈ T* : S ⇒* w }</div>
        <div class="formula" style="font-size:1rem">E → E + T | T &nbsp; T → T * F | F &nbsp; F → ( E ) | i &nbsp;&nbsp; (left recursion ⇒ left associative; deeper layer ⇒ higher precedence)</div>`,
      diagram: {
        w: 1100, h: 200, title: 'From grammar to meaning', desc: 'Productions license derivations; any derivation order produces the same parse tree; the tree determines meaning; a transduction grammar turns it into output.',
        nodes: [['g', 10, 70, 170, 60, 'Grammar', 'productions', 'slate'], ['d', 220, 20, 200, 56, 'Leftmost derivation', 'rewrite first NT', 'blue'], ['r', 220, 120, 200, 56, 'Rightmost derivation', 'rewrite last NT', 'purple'], ['t', 470, 70, 180, 60, 'Parse tree', 'unique ⇔ unambiguous', 'green'], ['o', 700, 20, 380, 56, 'Transduction: postfix / AST', 'output per rule', 'amber'], ['m', 700, 120, 380, 56, 'Meaning: evaluation order', 'precedence, associativity', 'amber']],
        edges: [['g', 'd', ''], ['g', 'r', ''], ['d', 't', ''], ['r', 't', ''], ['t', 'o', ''], ['t', 'm', '']]
      },
      legend: [['blue', 'Leftmost'], ['purple', 'Rightmost'], ['green', 'Same tree']]
    },
    D: {
      intro: 'Type an expression over i, +, *, ( and ). Watch the leftmost derivation rewrite one nonterminal per step while the parse tree grows, then the rightmost derivation build the same tree in a different order. Compare the ambiguous grammar’s two trees (and their different values), the layered grammar’s single tree, the reduction algorithm removing useless rules, and transduction to postfix and an AST.',
      whatif: 'Try i+i+i on the ambiguous grammar: two trees, but the same value because + is associative — ambiguity can be harmless for meaning yet fatal for a parser. Try (i+i)*i: the parentheses force one structure.',
      reality: 'Every tree is found by a real chart parser that enumerates all parses of the sentence; derivations are read off the trees; values use i = 2, 3, 4, … from left to right.'
    },
    E: [
      ['Leftmost derivation', 'Rewrite the leftmost nonterminal each step.', 'What top-down parsers do.', 'Derivation', 'Grammar, sentence', 'Sentential forms', 'Rightmost.'],
      ['Rightmost derivation', 'Rewrite the rightmost nonterminal.', 'Reverse = bottom-up parse.', 'Derivation order', 'Same tree', 'Different order', 'Ambiguity.'],
      ['Ambiguity', 'Two trees for one sentence.', 'Meaning not determined.', 'Ambiguous grammar', 'E → E+E | E*E', 'Two values', 'Fix it.'],
      ['Precedence layers', 'E, T, F with left recursion.', 'One tree, right meaning.', 'Unambiguous grammar', 'Layered grammar', 'Unique tree', 'Clean up.'],
      ['Grammar reduction', 'Remove non-terminable, then non-generable.', 'No dead rules.', 'Reduced grammar', 'Any CFG', 'Smaller CFG', 'Translate.'],
      ['Transduction', 'Output attached to each rule.', 'Postfix and ASTs.', 'Syntax-directed translation', 'Parse tree', 'Postfix, AST', 'Parse (LL).']
    ],
    F: [
      { term: 'Context-free grammar', alias: ['context free grammar', 'cfg', 'grammar', 'production', 'nonterminal', 'terminal', 'start symbol', 'bnf', 'ebnf', 'language of a grammar'], def: 'G = (N, T, P, S) with productions A → α; L(G) is all terminal strings derivable from S.', purpose: 'Specify syntax.', how: 'Productions rewrite nonterminals.', example: 'E → E + T | T.', related: 'Parser', deep: '<p>Context-free = the rewrite of A does not depend on its neighbours.</p>' },
      { term: 'Derivation', alias: ['derivation', 'leftmost derivation', 'rightmost derivation', 'sentential form', 'canonical derivation'], def: 'A sequence of rewrites S ⇒ … ⇒ w; leftmost/rightmost fix which nonterminal is rewritten.', purpose: 'Show membership; models parsers.', how: 'Apply one production per step.', example: 'E ⇒ E + T ⇒ T + T ⇒ …', related: 'Parse tree', deep: '<p>LL parsers trace leftmost derivations; LR parsers trace rightmost derivations in reverse.</p>' },
      { term: 'Parse tree', alias: ['parse tree', 'derivation tree', 'concrete syntax tree', 'yield', 'frontier'], def: 'Tree whose internal nodes are nonterminals expanded by productions; leaves read left to right give the sentence.', purpose: 'Order-independent structure.', how: 'One child per right-side symbol.', example: 'i + i * i with * below +.', related: 'AST', deep: '<p>Left recursion makes left-branching trees; right recursion right-branching.</p>' },
      { term: 'Ambiguity', alias: ['ambiguity', 'ambiguous grammar', 'dangling else', 'precedence', 'associativity', 'operator precedence'], def: 'A sentence with two parse trees (two leftmost derivations).', purpose: 'Detect unclear syntax.', how: 'Find two trees; fix with layers or rules.', example: 'E → E + E | E * E | i on i + i * i.', related: 'Precedence', deep: '<p>Deciding ambiguity is undecidable; some languages are inherently ambiguous.</p>' },
      { term: 'Grammar reduction', alias: ['reduced grammar', 'useless symbol', 'terminable', 'generable', 'reachable', 'productive', 'grammar reduction'], def: 'Keep only nonterminals that derive terminal strings (terminable) and are reachable from S (generable).', purpose: 'Remove dead rules.', how: 'Terminable first, then generable.', example: 'B → b B never terminates → removed.', related: 'Parse tables', deep: '<p>Order matters: removing non-terminable symbols can make others unreachable.</p>' },
      { term: 'Transduction grammar', alias: ['transduction grammar', 'syntax directed translation', 'translation scheme', 'string to tree', 'postfix translation', 'abstract syntax tree'], def: 'Each production A → α ⇒ β also produces output β (string or tree) as α is derived.', purpose: 'Translate while parsing.', how: 'Output in rule order.', example: 'E → E + T ⇒ E T + gives postfix.', related: 'Attribute grammars', deep: '<p>Simple transduction: output keeps the same nonterminal order as the input side.</p>' }
    ],
    G: function () {
      const Cf = VCS.cfg, toks = Cf.tokens('i+i*i'), A = Cf.parseAll(Cf.G.ambiguous, toks), Lt = Cf.parseAll(Cf.G.layered, toks)[0], L = Cf.derivation(Lt), R = Cf.derivation(Lt, true), Rd = Cf.reduce(Cf.REDUCE), vals = [2, 3, 4];
      return {
        intro: 'Sentence i + i * i (values 2, 3, 4). Layered grammar E → E + T | T, T → T * F | F, F → ( E ) | i.',
        steps: [
          ['Leftmost derivation', `<div class="calc">${L.forms.join('\n⇒ ')}</div>`],
          ['Rightmost derivation', `<div class="calc">${R.forms.join('\n⇒ ')}\n(${R.forms.length - 1} steps, same tree)</div>`],
          ['Ambiguous grammar', `<div class="calc">E → E + E | E * E | ( E ) | i gives ${A.length} trees:\nvalues ${A.map(t => Cf.evaluate(t, vals)).join(' and ')}</div>`],
          ['Layered grammar', `<div class="calc">${Cf.parseAll(Cf.G.layered, toks).length} tree, value <span class="hl">${Cf.evaluate(Lt, vals)}</span></div>`],
          ['Grammar reduction', `<div class="calc">${Cf.show(Cf.REDUCE).join('\n')}\nterminable: {${Rd.term.join(', ')}} (not: ${Rd.notTerm.join(', ')})\ngenerable after removal: {${Rd.gen.join(', ')}} (not: ${Rd.notGen.join(', ')})\nreduced: ${Rd.r2.map(r => r[0] + ' → ' + r[1].join(' ')).join('; ')}</div>`],
          ['Transduction', `<div class="calc">postfix: ${Cf.postfix(Lt).join(' ')}\nAST nodes ${Cf.count(Cf.ast(Lt))} vs parse-tree nodes ${Cf.count(Lt)}</div>`]
        ],
        result: `<p>Both derivations have ${L.forms.length - 1} steps and build the same tree; the ambiguous grammar allows ${A.length} trees with different values, the layered one exactly one (value ${Cf.evaluate(Lt, vals)}).</p>`,
        interpret: 'Precedence and associativity are encoded in the grammar’s shape: deeper layers bind tighter, left recursion groups to the left.',
        tryit: ['How many parse trees does i+i+i have under E → E + E | i?', '<div class="calc"><span class="hl">2</span> — (i+i)+i and i+(i+i)</div>']
      };
    },
    H: {
      tables: [
        { title: 'Leftmost vs rightmost', head: ['', 'Leftmost', 'Rightmost'], rows: [['Rewrites', 'First nonterminal', 'Last nonterminal'], ['Parser family', 'Top-down (LL)', 'Bottom-up (LR), reversed'], ['Tree built', 'Same', 'Same'], ['Uniqueness ⇔', 'Unambiguous grammar', 'Unambiguous grammar']] },
        { title: 'Grammar shape and meaning', head: ['Shape', 'Effect'], rows: [['E → E + T', 'Left associative +'], ['E → T + E', 'Right associative +'], ['+ in E, * in T', '* binds tighter'], ['E → E + E', 'Ambiguous']] }
      ],
      choose: { options: ['Left recursion E → E op T', 'Right recursion E → T op E', 'Separate layer'], questions: [['Subtraction must group (a − b) − c', [3, 0, 1], [1, 0, 0], 'Left associative.'], ['Exponentiation must group a ^ (b ^ c)', [0, 3, 1], [0, 1, 0], 'Right associative.'], ['Multiplication must bind tighter than addition', [1, 1, 3], [0, 0, 1], 'Precedence level.']] }
    },
    I: {
      adv: [['Precise syntax', 'Machine-checkable.'], ['Generates parsers', 'Tools read grammars.'], ['Structure = meaning', 'Trees drive translation.'], ['Composable', 'Layers and modules.']],
      dis: [['Ambiguity undecidable', 'No general check.'], ['Context-free only', 'Types, scopes need more.'], ['Shape affects parsers', 'Left recursion vs LL.']],
      lim: [['Declarations before use', 'Not context-free.'], ['Indentation', 'Needs lexer help.'], ['Large grammars', 'Hard to maintain.']],
      apps: [['Language specifications', ''], ['Parser generators', ''], ['Data formats', ''], ['NLP', '']]
    },
    J: {
      defs: [['Ambiguous grammar', `Some sentence has ${kw('two parse trees')}.`], ['Leftmost derivation', `Always rewrite the ${kw('leftmost nonterminal')}.`], ['Reduced grammar', `Every nonterminal ${kw('terminable and generable')}.`]],
      two: [['How do you show a grammar is ambiguous?', `<p>Exhibit ${kw('two trees')} (or two leftmost derivations) for one sentence.</p>`], ['How is left associativity expressed?', `<p>${kw('Left recursion')}: E → E − T.</p>`], ['Why terminable before generable?', `<p>Removing rules can make symbols ${kw('unreachable')}.</p>`]],
      five: [['Give leftmost and rightmost derivations for i * (i + i).', '<p>Use the layered grammar.</p>'], ['Show E → E + E | E * E | i is ambiguous and fix it.', '<p>Two trees; E/T/F layers.</p>']],
      ten: [['Explain how grammar structure determines precedence and associativity, with derivations, trees and a transduction to postfix.', '<p>Layers, recursion direction, tree, postfix output.</p>']],
      numerical: [['Steps in a leftmost derivation of i with E → E + T | T, T → T * F | F, F → i?', '<div class="calc">E ⇒ T ⇒ F ⇒ i: <span class="hl">3</span></div>'], ['Value of 2 + 3 * 4 under the layered grammar?', '<div class="calc"><span class="hl">14</span></div>']],
      marks: '<ul class="mb-0"><li>Derivations: 3.</li><li>Ambiguity: 3.</li><li>Reduction: 2.</li><li>Transduction: 2.</li></ul>',
      keywords: ['CFG', 'production', 'leftmost', 'rightmost', 'parse tree', 'ambiguity', 'precedence', 'associativity', 'reduction', 'transduction']
    },
    K: [
      { t: 'mcq', q: 'A grammar is ambiguous if some sentence has…', o: ['Two derivations', 'Two parse trees', 'A left-recursive rule', 'An ε-production'], a: 1, why: 'Two trees (or two leftmost derivations).', no: ['Leftmost vs rightmost of one tree are two derivations.', null, 'Not ambiguity.', 'Not ambiguity.'] },
      { t: 'num', q: 'How many parse trees does i+i*i have under E → E + E | E * E | i?', a: 2, tol: 0, why: '+ or * at the root.' },
      { t: 'tf', q: 'True or false: the leftmost and rightmost derivations of a sentence in an unambiguous grammar build the same parse tree.', a: true, why: 'Order differs, tree is the same.' },
      { t: 'scn', q: 'To make − left associative you should write…', o: ['E → T − E', 'E → E − T', 'E → E − E', 'E → − E'], a: 1, why: 'Left recursion.', no: ['Right associative.', null, 'Ambiguous.', 'Unary.'] },
      { t: 'num', q: 'Value of 2 + 3 * 4 with the layered E/T/F grammar?', a: 14, tol: 0, why: '* deeper.' },
      { t: 'fill', q: 'A nonterminal that derives at least one terminal string is called ____.', a: ['terminable', 'productive'], why: 'Terminable.' },
      { t: 'mcq', q: 'In a grammar, B → b B is the only rule for B. B is…', o: ['Generable only', 'Not terminable', 'Ambiguous', 'Nullable'], a: 1, why: 'Never ends.', no: ['May or may not be.', null, 'No.', 'No.'] },
      { t: 'mcq', q: 'The postfix translation of i + i * i (layered grammar) is…', o: ['i i + i *', 'i i i * +', '+ i * i i', 'i + i i *'], a: 1, why: 'Children then operator.', no: ['Wrong tree.', null, 'Prefix.', 'Mixed.'] },
      { t: 'order', q: 'Order the steps to reduce a grammar.', o: ['Find terminable nonterminals', 'Remove rules using non-terminable symbols', 'Find generable nonterminals', 'Remove rules of non-generable symbols'], why: 'Terminable first.' },
      { t: 'match', q: 'Match.', o: [['Leftmost derivation', 'Top-down parsers'], ['Rightmost derivation (reversed)', 'Bottom-up parsers'], ['Transduction grammar', 'Output per production'], ['Precedence layers', 'Removes expression ambiguity']], why: 'Concepts.' },
      { t: 'tf', q: 'True or false: there is an algorithm that decides whether any CFG is ambiguous.', a: false, why: 'Undecidable.' }
    ],
    L: { scenario: 'A teammate’s calculator grammar E → E + E | E * E | ( E ) | i gives 20 for 2 + 3 * 4. Explain and fix.', model: '<p>“The grammar is <b>ambiguous</b>: i + i * i has two <b>parse trees</b>, one with * at the root (20) and one with + at the root (14). The parser happened to pick the wrong one. Rewrite in <b>precedence layers</b> — E → E + T | T, T → T * F | F, F → ( E ) | i — so * sits deeper and binds tighter, and <b>left recursion</b> makes both operators left associative. Now every sentence has exactly one tree, its <b>leftmost derivation</b> is unique, and a <b>transduction</b> to postfix gives 2 3 4 * +.”</p>', checklist: ['Ambiguity identified', 'Two trees/values', 'Layered grammar', 'Left recursion → associativity', 'Unique derivation', 'Postfix/AST'] },
    M: {
      myths: [['Different derivations mean ambiguity.', 'Only different trees do.', ''], ['Ambiguity can always be detected.', 'Undecidable in general.', ''], ['Precedence must be handled in the parser code.', 'Grammar layers encode it.', ''], ['Removing unreachable first is fine.', 'Terminable first, then generable.', ''], ['Parse tree = AST.', 'AST drops chains and punctuation.', '']],
      sheet: { def: 'A CFG defines syntax; derivations rewrite nonterminals; trees give structure; ambiguity = two trees.', flow: 'grammar → derivation → tree → (fix ambiguity) → reduce → transduce', points: ['Leftmost ↔ LL; rightmost ↔ LR.', 'Layers = precedence.', 'Left recursion = left associativity.', 'Terminable then generable.', 'Transduction outputs postfix/AST.'], keywords: ['CFG', 'derivation', 'parse tree', 'ambiguity', 'transduction'], formula: 'E → E + T | T; T → T * F | F; F → ( E ) | i' }
    }
  });
})();
