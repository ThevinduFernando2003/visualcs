/* VisualCS content — Rooted trees, m-ary counting, binary search trees, expression trees and traversals (sections A–M). Simulation: js/viz/binary-trees.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  /* ---------- m-ary counting ---------- */
  /** Full m-ary tree: given one of n (vertices), i (internal) or l (leaves), return all three (or an error). */
  function mary(m, known, val) {
    let n, i, l;
    if (known === 'n') { n = val; i = (n - 1) / m; l = ((m - 1) * n + 1) / m; }
    else if (known === 'i') { i = val; n = m * i + 1; l = (m - 1) * i + 1; }
    else { l = val; n = (m * l - 1) / (m - 1); i = (l - 1) / (m - 1); }
    const ok = [n, i, l].every(x => Number.isInteger(x) && x >= 0);
    return { m, n, i, l, ok };
  }
  /** Smallest possible height of an m-ary tree with l leaves: ⌈log_m l⌉. */
  const minHeight = (m, l) => { let h = 0, c = 1; while (c < l) { c *= m; h++; } return h; };
  /** Grow a full m-ary tree by expanding leaves in breadth-first order (keeps it balanced). */
  function growMary(m, internal) {
    let id = 0; const root = { id: id++, kids: [], depth: 0 }; const queue = [root], steps = [];
    for (let k = 0; k < internal; k++) {
      const v = queue.shift();
      for (let j = 0; j < m; j++) { const c = { id: id++, kids: [], depth: v.depth + 1 }; v.kids.push(c); queue.push(c); }
      steps.push({ expand: v.id, n: id, i: k + 1, l: id - (k + 1), h: Math.max(...queue.map(q => q.depth)) });
    }
    return { root, steps };
  }

  /* ---------- binary search trees ---------- */
  /** Read keys separated by commas or spaces; numeric if every key is a number. */
  function parseKeys(text) {
    const raw = text.split(/[,\s]+/).map(s => s.trim()).filter(Boolean);
    if (!raw.length) throw new Error('type some keys, e.g. 50 30 70');
    const num = raw.every(s => isFinite(+s));
    return { keys: num ? raw.map(Number) : raw.map(s => s.toLowerCase()), numeric: num };
  }
  const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
  /** Insert keys one at a time; each step records the comparison path. Duplicates are skipped. */
  function bstBuild(keys) {
    let root = null, id = 0; const steps = [], nodes = [];
    keys.forEach(key => {
      const path = [];
      if (!root) { root = { id: id++, label: key, key, kids: [null, null], depth: 0 }; nodes.push(root); steps.push({ key, path, node: root.id, dup: false }); return; }
      let cur = root;
      for (;;) {
        const c = cmp(key, cur.key); path.push({ id: cur.id, key: cur.key, c });
        if (c === 0) { steps.push({ key, path, node: cur.id, dup: true }); return; }
        const side = c < 0 ? 0 : 1;
        if (!cur.kids[side]) { const n = { id: id++, label: key, key, kids: [null, null], depth: cur.depth + 1 }; cur.kids[side] = n; nodes.push(n); steps.push({ key, path, node: n.id, side, parent: cur.id, dup: false }); return; }
        cur = cur.kids[side];
      }
    });
    return { root, nodes, steps, height: nodes.length ? Math.max(...nodes.map(n => n.depth)) : -1 };
  }
  /** Search: path of compared nodes, found or not. */
  function bstSearch(root, key) {
    const path = []; let cur = root;
    while (cur) { const c = cmp(key, cur.key); path.push({ id: cur.id, key: cur.key, c }); if (c === 0) return { path, found: true }; cur = cur.kids[c < 0 ? 0 : 1]; }
    return { path, found: false };
  }

  /* ---------- traversals ---------- */
  function order(root, kind) {
    const out = [];
    (function go(v) {
      if (!v) return;
      const kids = v.kids.filter(Boolean);
      if (kind === 'pre') out.push(v);
      if (kind === 'in' && v.kids.length === 2) { go(v.kids[0]); out.push(v); go(v.kids[1]); return; }
      if (kind === 'in') { go(kids[0]); out.push(v); kids.slice(1).forEach(go); return; }
      kids.forEach(go);
      if (kind === 'post') out.push(v);
    })(root);
    return out;
  }

  /* ---------- expression trees ---------- */
  const OPS = { '+': [1, 'L'], '-': [1, 'L'], '*': [2, 'L'], '/': [2, 'L'], '^': [3, 'R'] };
  const SHOW = { '-': '−', '*': '×', '/': '÷', '^': '^', '+': '+' };
  function tokenize(s) {
    const t = [], re = /\s*(\d+(?:\.\d+)?|[A-Za-z]\w*|[-+*/^()×÷−])/y; let m; re.lastIndex = 0;
    s = s.trim();
    while (re.lastIndex < s.length) {
      const at = re.lastIndex; m = re.exec(s);
      if (!m) throw new Error(`unexpected “${s.slice(at).trim()[0]}” at position ${at + 1}`);
      t.push(m[1].replace('×', '*').replace('÷', '/').replace('−', '-'));
      if (/^\s*$/.test(s.slice(re.lastIndex))) break;
    }
    return t;
  }
  /** Shunting-yard straight into a tree. Unary minus is not allowed (write 0 − x). */
  function parseExpr(text) {
    const toks = tokenize(text); let id = 0;
    const out = [], ops = [];
    const leaf = v => ({ id: id++, label: v, tok: v, kids: [null, null], leaf: true });
    const reduce = () => {
      const op = ops.pop(), b = out.pop(), a = out.pop();
      if (!a || !b) throw new Error(`operator ${SHOW[op] || op} is missing an operand (unary minus is not supported — write (0 − x))`);
      out.push({ id: id++, label: SHOW[op], tok: op, kids: [a, b] });
    };
    let prev = 'op';
    toks.forEach(tk => {
      if (OPS[tk]) {
        if (prev === 'op') throw new Error(`operator ${SHOW[tk]} needs a left operand (unary minus is not supported — write (0 − x))`);
        while (ops.length && OPS[ops[ops.length - 1]] && (OPS[ops[ops.length - 1]][0] > OPS[tk][0] || (OPS[ops[ops.length - 1]][0] === OPS[tk][0] && OPS[tk][1] === 'L'))) reduce();
        ops.push(tk); prev = 'op';
      } else if (tk === '(') { if (prev === 'val') throw new Error('missing operator before “(”'); ops.push(tk); prev = 'op'; }
      else if (tk === ')') { if (prev === 'op') throw new Error('missing operand before “)”'); while (ops.length && ops[ops.length - 1] !== '(') reduce(); if (!ops.length) throw new Error('unmatched “)”'); ops.pop(); prev = 'val'; }
      else { if (prev === 'val') throw new Error(`missing operator before “${tk}”`); out.push(leaf(tk)); prev = 'val'; }
    });
    while (ops.length) { if (ops[ops.length - 1] === '(') throw new Error('unmatched “(”'); reduce(); }
    if (out.length !== 1) throw new Error('incomplete expression');
    const root = out[0];
    (function dep(v, d) { if (!v) return; v.depth = d; v.kids.forEach(k => dep(k, d + 1)); })(root, 0);
    return root;
  }
  /** Fully parenthesised infix from the tree. */
  const infix = v => (v.leaf ? v.label : `(${infix(v.kids[0])} ${v.label} ${infix(v.kids[1])})`);
  const apply = (op, a, b) => ({ '+': a + b, '-': a - b, '*': a * b, '/': a / b, '^': Math.pow(a, b) }[op]);
  /** Evaluate postfix (left to right) or prefix (right to left) with a stack; returns every stack snapshot. */
  function evalStack(seq, kind, vals) {
    vals = vals || {};
    const list = kind === 'pre' ? seq.slice().reverse() : seq, stack = [], steps = [];
    for (const v of list) {
      if (v.leaf) {
        const x = isFinite(+v.tok) ? +v.tok : vals[v.tok];
        if (x == null) return { ok: false, steps, missing: v.tok };
        stack.push(x); steps.push({ v, push: x, stack: stack.slice() });
      } else {
        let a, b;
        if (kind === 'pre') { a = stack.pop(); b = stack.pop(); } else { b = stack.pop(); a = stack.pop(); }
        const r = apply(v.tok, a, b); stack.push(r); steps.push({ v, a, b, r, stack: stack.slice() });
      }
    }
    return { ok: true, steps, value: stack[0] };
  }

  /* ---------- drawing ---------- */
  /** Positions: binary trees by inorder index (left/right visible), m-ary trees by leaf order. */
  function layout(root, binary) {
    const pos = {}; let x = 0, maxD = 0;
    (function go(v, d) {
      if (!v) return; maxD = Math.max(maxD, d);
      if (binary) { go(v.kids[0], d + 1); pos[v.id] = [x++, d]; go(v.kids[1], d + 1); return; }
      const kids = v.kids.filter(Boolean);
      if (!kids.length) { pos[v.id] = [x++, d]; return; }
      kids.forEach(k => go(k, d + 1));
      pos[v.id] = [(pos[kids[0].id][0] + pos[kids[kids.length - 1].id][0]) / 2, d];
    })(root, 0);
    return { pos, cols: Math.max(x, 1), rows: maxD + 1 };
  }
  /** SVG for a rooted tree. o.node(v) → {fill, stroke, ring, sub, subColor}; o.edge(parent, child) → {color, width}. */
  function svg(root, o) {
    o = o || {};
    if (!root) return '<p class="pl-note">(empty tree)</p>';
    const L = layout(root, o.binary !== false), R = o.r || 21, gx = o.gx || 58, gy = o.gy || 70;
    const W = Math.max(320, L.cols * gx + 40), H = L.rows * gy + 30 + (o.extra || 0);
    const P = id => [20 + gx / 2 + L.pos[id][0] * gx, 32 + L.pos[id][1] * gy];
    let s = `<svg viewBox="0 0 ${W} ${H}" width="${W}" role="img" aria-label="${o.label || 'Tree'}">`, nodes = '';
    (function go(v) {
      if (!v) return;
      const [x, y] = P(v.id);
      v.kids.forEach((k, j) => {
        if (!k) return;
        const [x2, y2] = P(k.id), st = Object.assign({ color: 'var(--border-strong)', width: 2.2 }, o.edge ? o.edge(v, k, j) : {});
        s += `<line x1="${x}" y1="${y}" x2="${x2}" y2="${y2}" stroke="${st.color}" stroke-width="${st.width}"/>`;
        go(k);
      });
      const st = Object.assign({ fill: 'var(--surface)', stroke: 'var(--tp, #2563eb)', text: 'var(--text)' }, o.node ? o.node(v) : {});
      const lab = String(st.label != null ? st.label : v.label != null ? v.label : '');
      const fs = lab.length <= 1 ? 19 : Math.max(8, Math.min(16, Math.floor((2 * R - 6) / (0.6 * lab.length))));
      if (st.ring) nodes += `<circle cx="${x}" cy="${y}" r="${R + 6}" fill="none" stroke="${st.ring}" stroke-width="3"/>`;
      nodes += `<circle cx="${x}" cy="${y}" r="${R}" fill="var(--surface)"/><circle cx="${x}" cy="${y}" r="${R}" fill="${st.fill}" stroke="${st.stroke}" stroke-width="2.5"/><text x="${x}" y="${y + fs / 3}" text-anchor="middle" font-size="${fs}" font-weight="800" fill="${st.text}">${VCS.esc(lab)}</text>`;
      if (st.sub != null) nodes += `<text x="${x + R + 3}" y="${y - R + 4}" font-size="11.5" font-weight="800" fill="${st.subColor || '#7c3aed'}">${st.sub}</text>`;
    })(root);
    return s + nodes + '</svg>';
  }

  const presets = {
    fruit: { name: 'Fruit words', text: 'mango, kiwi, peach, apple, lime, plum, fig, cherry, grape, pear, banana' },
    nums: { name: 'Numbers', text: '50 30 70 20 40 60 80 35 65 90' },
    sorted: { name: 'Sorted input', text: '10 20 30 40 50 60 70' }
  };
  const exprs = {
    sum: { name: '(3 + 4) × (8 − 6 ÷ 2)', text: '(3 + 4) * (8 - 6 / 2)' },
    pow: { name: '2 ^ 3 ^ 2 − 5 × (1 + 3)', text: '2 ^ 3 ^ 2 - 5 * (1 + 3)' },
    vars: { name: '(x + y) ^ 2 ÷ (x − y)', text: '(x + y) ^ 2 / (x - y)', vals: { x: 5, y: 3 } }
  };
  VCS.btree = { mary, minHeight, growMary, parseKeys, bstBuild, bstSearch, order, tokenize, parseExpr, infix, evalStack, layout, svg, presets, exprs };

  VCS.defineTopic('binary-trees', {
    tagline: 'Give a tree a <b>root</b> and it becomes a hierarchy: parents, children, leaves and levels. Counting formulas pin down full m-ary trees, <b>binary search trees</b> find a key in O(height) comparisons, and <b>expression trees</b> turn into prefix and postfix notation by simple traversals.',
    A: {
      what: 'A rooted tree is a tree with one vertex chosen as the root, so every edge points from a parent to a child. In an m-ary tree every internal vertex has at most m children (a full m-ary tree: exactly m). A binary search tree (BST) stores keys so that everything in a node’s left subtree is smaller and everything in its right subtree is larger. An expression tree has operators at internal vertices and operands at the leaves. Preorder, inorder and postorder traversals visit a binary tree in root-left-right, left-root-right and left-right-root order.',
      why: 'Hierarchies are everywhere — file systems, organisation charts, parse trees, decision trees, indexes. Counting formulas answer “how many leaves / how tall” questions; BSTs give fast search; traversals are how compilers and calculators turn expressions into code (postfix is how a stack machine computes).',
      problem: 'Organise data hierarchically, search it quickly, and convert between expression notations without ambiguity.',
      where: 'Database and file-system indexes (B-trees), compilers (abstract syntax trees), calculators and the JVM (postfix / stack code), Huffman codes, decision trees, tournament brackets, priority queues (heaps).',
      happens: 'Count: a full m-ary tree with i internal vertices has n = mi + 1 vertices and l = (m − 1)i + 1 leaves. BST insert: compare with the root, go left if smaller and right if larger, attach where you fall off. Traverse: visit the root before (pre), between (in) or after (post) its subtrees. Evaluate postfix: read left to right, push operands, and on an operator pop two, apply, push the result.',
      model: '<b>A family tree upside down:</b> the root is the ancestor; children hang below; leaves have no children. A BST is a decision game of “smaller → left, larger → right”; an expression tree is the recipe a calculator follows from the bottom up.',
      outcomes: ['Use root, parent, child, sibling, ancestor, descendant, leaf, internal vertex, level and height correctly.', 'Apply n = mi + 1 and the related formulas for full m-ary trees; bound the height by l ≤ mʰ.', 'Build a BST by insertion and trace a search; explain why height matters.', 'Build an expression tree and write its prefix, infix and postfix forms.', 'Evaluate prefix and postfix expressions with a stack.']
    },
    B: {
      title: 'A tournament bracket and a library catalogue',
      story: 'A knockout tournament is a full binary tree: each match (internal vertex) has two players coming in, the champion is the root, and the entrants are leaves. With 64 entrants there must be 63 matches — every match knocks out exactly one player. A library catalogue drawer, on the other hand, works like a binary search tree: at each card, “earlier in the alphabet” goes left and “later” goes right, so you find a title in a handful of looks — as long as the drawer is balanced.',
      life: [['🏆', 'Champion', 'Root.'], ['⚔️', 'Match', 'Internal vertex with 2 children.'], ['🙋', 'Entrant', 'Leaf.'], ['🔢', 'Round', 'Level.'], ['🗂️', 'Catalogue card “left = earlier”', 'BST ordering.']],
      tech: [['Level / depth', 'Edges from the root', ''], ['Height', 'Largest level', ''], ['Full m-ary', 'Every internal vertex has exactly m children', ''], ['Balanced', 'All leaves at levels h or h − 1', ''], ['BST invariant', 'left < node < right', '']],
      map: [['64 entrants → 63 matches', 'i = l − 1 for full binary trees', ''], ['Rounds needed', 'h = ⌈log₂ l⌉', '6 rounds for 64.'], ['Find a title', 'BST search', 'O(h) comparisons.']],
      reality: 'Real indexes use B-trees (very wide m-ary trees) so the height stays tiny on disk, and self-balancing BSTs (AVL, red–black) so insertion order cannot make a tree tall.'
    },
    C: {
      intro: 'Vocabulary, counting formulas and the three ways to walk a binary tree.',
      math: `<div class="formula">Full m-ary tree: n = mi + 1 &nbsp;·&nbsp; l = (m − 1)i + 1 &nbsp;·&nbsp; i = (n − 1)/m &nbsp;·&nbsp; l = ((m − 1)n + 1)/m &nbsp;·&nbsp; n = (ml − 1)/(m − 1)</div>
        <div class="formula" style="font-size:1rem">m-ary tree of height h: l ≤ mʰ ⇒ h ≥ ⌈log<sub>m</sub> l⌉ (equality when full and balanced) &nbsp;&nbsp; Pre: root·L·R &nbsp; In: L·root·R &nbsp; Post: L·R·root</div>`,
      diagram: {
        w: 1100, h: 240, title: 'From a tree to its notations', desc: 'An infix expression is parsed into an expression tree with operators at internal vertices and operands at leaves. A preorder traversal of the tree gives prefix (Polish) notation, an inorder traversal with parentheses gives infix, and a postorder traversal gives postfix (reverse Polish) notation, which a stack evaluates left to right.',
        nodes: [['inf', 20, 90, 170, 64, 'Infix', '(3 + 4) × 5', 'slate'], ['tree', 250, 90, 180, 64, 'Expression tree', 'ops inside, operands leaves', 'green'], ['pre', 500, 10, 200, 56, 'Preorder', 'prefix: × + 3 4 5', 'blue'], ['in', 500, 94, 200, 56, 'Inorder', 'infix (with brackets)', 'slate'], ['post', 500, 178, 200, 56, 'Postorder', 'postfix: 3 4 + 5 ×', 'purple'], ['stack', 780, 120, 200, 64, 'Stack evaluation', 'push, pop 2, apply', 'amber']],
        edges: [['inf', 'tree', 'parse'], ['tree', 'pre', ''], ['tree', 'in', ''], ['tree', 'post', ''], ['post', 'stack', 'left → right'], ['pre', 'stack', 'right → left']]
      },
      legend: [['green', 'Tree structure'], ['blue', 'Root first'], ['purple', 'Root last']]
    },
    D: {
      intro: 'Three modes. <b>m-ary counting</b> grows a full m-ary tree one internal vertex at a time and checks n = mi + 1, l = (m − 1)i + 1 and l ≤ mʰ. <b>BST</b> inserts your keys one by one, showing every comparison, then searches for a key and finishes with the inorder traversal (always sorted). <b>Expression tree</b> parses an infix expression, walks the chosen traversal, then evaluates the prefix or postfix string with a stack.',
      whatif: 'Insert the same keys in sorted order: the BST becomes a path and search degrades to O(n). Change m from 2 to 3 with the same number of internal vertices and watch the leaf count jump. Switch the expression traversal between preorder and postorder and compare the stack direction.',
      reality: 'BST keys are compared numerically if every key is a number, otherwise alphabetically (case-insensitive). Duplicates are skipped. Expressions support + − × ÷ ^ and brackets; ^ is right-associative; unary minus is not supported.'
    },
    E: [
      ['Count with the m-ary formulas', 'Know one of n, i, l and m; derive the others; bound the height.', 'Each internal vertex adds m vertices.', 'Analyst', 'm and one count', 'n, i, l, h', 'Build trees.'],
      ['Insert keys into a BST', 'Compare from the root; smaller left, larger right; attach at the empty spot.', 'Maintains left < node < right.', 'BST', 'Key', 'Bigger tree', 'Search.'],
      ['Search the BST', 'Follow the same comparisons until found or an empty link.', 'At most height + 1 comparisons.', 'BST', 'Key', 'Found / not found', 'Traverse.'],
      ['Build an expression tree', 'Operators with lowest precedence become the highest vertices; brackets group subtrees.', 'Structure removes ambiguity.', 'Parser', 'Infix', 'Tree', 'Traverse.'],
      ['Traverse: pre, in, post', 'Visit the root before, between or after the subtrees.', 'Gives prefix, infix, postfix.', 'Recursion', 'Tree', 'Vertex order', 'Evaluate.'],
      ['Evaluate with a stack', 'Postfix: left to right; prefix: right to left. Push operands; on an operator pop two, apply, push.', 'No brackets or precedence needed.', 'Stack machine', 'Notation', 'Value', 'Done.']
    ],
    F: [
      { term: 'Rooted tree vocabulary', alias: ['rooted tree', 'root', 'parent', 'child', 'sibling', 'ancestor', 'descendant', 'subtree', 'internal vertex', 'leaf', 'leaves'], def: 'Root: the chosen top vertex. Parent/child: adjacent vertices one level apart. Leaf: no children. Internal vertex: has children.', purpose: 'Describe hierarchy.', how: 'Direct each edge away from the root.', example: 'In a file system, folders are internal vertices and files are leaves.', related: 'Level, height', deep: '<p>Ancestors of v are the vertices on the path from the root to v (excluding v); descendants are those with v as an ancestor.</p>' },
      { term: 'Level and height', alias: ['level', 'depth', 'height', 'balanced tree', 'balanced'], def: 'Level of v = length of the path from the root. Height = the maximum level.', purpose: 'Measures search cost and tree shape.', how: 'Count edges from the root.', example: 'A single vertex has height 0.', related: 'Balanced', deep: '<p>A rooted m-ary tree of height h is balanced if all leaves are at level h or h − 1.</p>' },
      { term: 'm-ary and full m-ary trees', alias: ['m-ary tree', 'm ary tree', 'full binary tree', 'binary tree', 'ternary tree', 'full m-ary tree'], def: 'Every internal vertex has at most m (full: exactly m) children. m = 2 is binary.', purpose: 'Gives exact counting formulas.', how: 'n = mi + 1.', example: 'A full binary tree with 10 leaves has 9 internal vertices.', related: 'Counting formulas', deep: '<p>Proof: every vertex except the root is a child of exactly one internal vertex, and each internal vertex has m children, so n − 1 = mi.</p>' },
      { term: 'Binary search tree', alias: ['binary search tree', 'bst', 'search tree'], def: 'A binary tree where every key in the left subtree of v is less than v’s key and every key in the right subtree is greater.', purpose: 'Fast search, insert and sorted listing.', how: 'Compare and branch.', example: 'Simulation BST mode.', related: 'Inorder traversal', deep: '<p>Search, insert and delete take O(h); h is ⌈log₂(n + 1)⌉ − 1 at best and n − 1 at worst (sorted input).</p>' },
      { term: 'Tree traversals', alias: ['traversal', 'preorder', 'inorder', 'postorder', 'pre-order', 'in-order', 'post-order', 'tree traversal'], def: 'Preorder: root, then subtrees left to right. Inorder: left subtree, root, right subtree. Postorder: subtrees, then root.', purpose: 'Systematically visit every vertex.', how: 'Recursion.', example: 'Inorder of a BST lists keys in sorted order.', related: 'Notation', deep: '<p>Inorder is defined for binary trees; for m-ary trees use the first subtree, then the root, then the rest.</p>' },
      { term: 'Expression tree', alias: ['expression tree', 'parse tree', 'syntax tree', 'abstract syntax tree'], def: 'Binary tree with operators at internal vertices and operands at leaves.', purpose: 'Unambiguous representation of an expression.', how: 'Lowest-precedence operator at the root.', example: '(3 + 4) × 5: × at the root.', related: 'Prefix/postfix', deep: '<p>Compilers build these (ASTs) before generating code.</p>' },
      { term: 'Prefix and postfix notation', alias: ['prefix notation', 'postfix notation', 'polish notation', 'reverse polish notation', 'rpn', 'infix notation'], def: 'Prefix (Polish): operator before its operands. Postfix (reverse Polish): operator after its operands.', purpose: 'No brackets or precedence rules needed.', how: 'Preorder / postorder traversal.', example: '3 4 + 5 × = 35.', related: 'Stack evaluation', deep: '<p>Evaluate postfix left to right with a stack; evaluate prefix right to left (popping the first operand first).</p>' }
    ],
    G: function () {
      const B = VCS.btree, T = B.bstBuild(B.parseKeys(presets.nums.text).keys), root = B.parseExpr(exprs.sum.text);
      const pre = B.order(root, 'pre'), post = B.order(root, 'post'), ev = B.evalStack(post, 'post'), ep = B.evalStack(pre, 'pre');
      const s = B.bstSearch(T.root, 65), m3 = B.mary(3, 'i', 13);
      return {
        intro: 'Three exam-style calculations: an m-ary count, a BST, and an expression tree with prefix and postfix evaluation.',
        steps: [
          ['Full 3-ary tree with 13 internal vertices', `<div class="calc">n = mi + 1 = 3·13 + 1 = ${m3.n}\nl = (m − 1)i + 1 = 2·13 + 1 = ${m3.l}\nheight ≥ ⌈log₃ ${m3.l}⌉ = ${B.minHeight(3, m3.l)}</div>`],
          ['Insert 50 30 70 20 40 60 80 35 65 90', `<div class="calc">${T.steps.slice(1).map(st => `${st.key}: ${st.path.map(p => `${p.key}${p.c < 0 ? '←' : '→'}`).join(' ')} attach ${st.side ? 'right' : 'left'} of ${st.path[st.path.length - 1].key}`).join('\n')}\nheight ${T.height}</div>`],
          ['Search for 65', `<div class="calc">${s.path.map(p => `${p.key}${p.c < 0 ? ' (65 smaller → left)' : p.c > 0 ? ' (65 larger → right)' : ' ✔ found'}`).join('\n')}\n${s.path.length} comparisons</div>`],
          ['Expression (3 + 4) × (8 − 6 ÷ 2)', `<div class="calc">prefix  ${pre.map(v => v.label).join(' ')}\npostfix ${post.map(v => v.label).join(' ')}\ninorder (brackets) ${B.infix(root)}</div>`],
          ['Evaluate the postfix with a stack', `<div class="calc">${ev.steps.map(st => `${st.v.label.padEnd(2)} → [${st.stack.join(', ')}]`).join('\n')}</div>`]
        ],
        result: `<p>The 3-ary tree has <b>${m3.n}</b> vertices and <b>${m3.l}</b> leaves. The BST has height ${T.height} and finds 65 in ${s.path.length} comparisons. The expression equals <b>${ev.value}</b> — postfix and prefix (${ep.value}) agree.</p>`,
        interpret: 'The inorder traversal of the BST gives 20 30 35 40 50 60 65 70 80 90 — sorted, which is a quick check that every insertion respected the BST rule. In postfix, each operator acts on the two most recent values — exactly what a stack provides.',
        tryit: ['A full binary tree has 21 vertices. How many leaves?', '<p>l = ((m − 1)n + 1)/m = (21 + 1)/2 = <b>11</b> (and i = 10).</p>']
      };
    },
    H: {
      tables: [
        { title: 'Traversals', head: ['', 'Preorder', 'Inorder', 'Postorder'], rows: [['Order', 'Root, L, R', 'L, Root, R', 'L, R, Root'], ['Expression tree gives', 'Prefix (Polish)', 'Infix (needs brackets)', 'Postfix (reverse Polish)'], ['BST gives', 'A copy order (rebuilds same tree)', 'Sorted keys', 'Safe deletion order'], ['Evaluate with a stack', 'Right → left', '—', 'Left → right']] },
        { title: 'BST height', head: ['Insertion order', 'Shape', 'Height (n keys)', 'Search'], rows: [['Random', 'Bushy', '≈ 2 ln n average', 'O(log n) expected'], ['Sorted', 'A path', 'n − 1', 'O(n)'], ['Median first (balanced)', 'Complete-ish', '⌈log₂(n + 1)⌉ − 1', 'O(log n)']] }
      ],
      choose: { options: ['Preorder', 'Inorder', 'Postorder'], questions: [['List the keys of a BST in increasing order?', [0, 3, 0], [0, 1, 0], 'Inorder.'], ['Evaluate an expression with a stack machine (operands first)?', [0, 0, 3], [0, 0, 1], 'Postfix.'], ['Copy a tree so that re-inserting gives the same shape?', [3, 0, 1], [1, 0, 0], 'Parents before children.'], ['Free memory (children before parents)?', [0, 0, 3], [0, 0, 1], 'Postorder.']] }
    },
    I: {
      adv: [['Exact counts', 'n, i, l from one value.'], ['Fast search', 'O(h) in a BST.'], ['Sorted for free', 'Inorder traversal.'], ['No brackets', 'Prefix/postfix are unambiguous.']],
      dis: [['Unbalanced BSTs', 'Sorted input gives O(n).'], ['Pointers', 'Memory overhead per node.'], ['Infix needs brackets', 'From an inorder walk.']],
      lim: [['Self-balancing needed', 'AVL / red–black trees for guarantees.'], ['Disk access', 'B-trees beat binary trees on disk.'], ['Unary operators', 'Need one-child vertices.']],
      apps: [['Compilers', 'Abstract syntax trees.'], ['Calculators / JVM', 'Postfix stack code.'], ['Indexes', 'BSTs and B-trees.'], ['Tournaments', 'Full binary trees.']]
    },
    J: {
      defs: [['Full m-ary tree', `Every internal vertex has ${kw('exactly m children')}.`], ['Binary search tree', `${kw('Left subtree < node < right subtree')} for every vertex.`], ['Postfix notation', `Operator ${kw('after')} its operands; evaluated with a ${kw('stack')}.`]],
      two: [['How many vertices in a full 5-ary tree with 100 internal vertices?', `<p>n = 5·100 + 1 = ${kw('501')}.</p>`], ['Which traversal lists a BST in sorted order?', `<p>${kw('Inorder')}.</p>`], ['Prefix of (a + b) × c?', `<p>${kw('× + a b c')}.</p>`]],
      five: [['Build a BST from 50 30 70 20 40 60 80 35 65 90 and search for 65.', '<p>Section G.</p>'], ['Evaluate the postfix 3 4 + 8 6 2 ÷ − ×.', '<p>Stack: [3] [3,4] [7] [7,8] [7,8,6] [7,8,6,2] [7,8,3] [7,5] [35] → 35.</p>']],
      ten: [['Rooted trees: define the terminology, prove n = mi + 1 for full m-ary trees, build a BST and an expression tree and derive prefix and postfix notation with evaluation.', '<p>Vocabulary → counting proof → height bound → BST insertion and search → expression tree → three traversals → stack evaluation → applications.</p>']],
      numerical: [['A chain letter: each person sends to 4 others. 100 people never send it on. How many saw it, and how many sent it?', '<div class="calc">full 4-ary, l = 100: n = (4·100 − 1)/3 = <span class="hl">133</span>, i = 99/3 = <span class="hl">33</span></div>'], ['Minimum height of a binary tree with 50 leaves?', '<div class="calc">⌈log₂ 50⌉ = <span class="hl">6</span></div>']],
      marks: '<ul class="mb-0"><li>Correct formula / rule: 2.</li><li>Tree drawn correctly: 3.</li><li>Traversal or stack trace: 3.</li><li>Final answer: 2.</li></ul>',
      keywords: ['rooted tree', 'leaf', 'internal vertex', 'level', 'height', 'full m-ary', 'balanced', 'BST', 'preorder', 'inorder', 'postorder', 'prefix', 'postfix']
    },
    K: [
      { t: 'num', q: 'A full binary tree has 15 internal vertices. How many leaves?', a: 16, tol: 0, why: 'l = (m − 1)i + 1 = 16.' },
      { t: 'num', q: 'A full 3-ary tree has 40 vertices. How many internal vertices?', a: 13, tol: 0, why: 'i = (n − 1)/m = 39/3.' },
      { t: 'mcq', q: 'Which traversal of a BST outputs the keys in increasing order?', o: ['Preorder', 'Inorder', 'Postorder', 'Level order'], a: 1, why: 'Left subtree, root, right subtree.', no: ['Root first.', null, 'Root last.', 'By levels.'] },
      { t: 'fill', q: 'The postfix form of (a + b) × c is a b + c ____.', a: ['×', '*', 'x'], why: 'Operator last.' },
      { t: 'num', q: 'Evaluate the postfix expression 5 1 2 + 4 × + 3 −.', a: 14, tol: 0, why: '5 + (1 + 2)×4 − 3 = 14.' },
      { t: 'num', q: 'Evaluate the prefix expression − × 2 3 4.', a: 2, tol: 0, why: '2 × 3 − 4.' },
      { t: 'tf', q: 'True or false: inserting keys into a BST in sorted order gives a tree of height n − 1.', a: true, why: 'Every key goes right — a path.' },
      { t: 'num', q: 'Smallest possible height of a binary tree with 33 leaves?', a: 6, tol: 0, why: '⌈log₂ 33⌉ = 6.' },
      { t: 'scn', q: 'A calculator receives 7 2 3 × −. What does it display?', o: ['1', '15', '−1', '27'], a: 0, why: '2 × 3 = 6, 7 − 6 = 1.', no: [null, 'Wrong order.', 'Popped the wrong way.', 'No.'] },
      { t: 'order', q: 'Order the BST insertion steps for a new key.', o: ['Start at the root', 'Compare the key with the current vertex', 'Go left if smaller, right if larger', 'Repeat until the link is empty', 'Attach the key as a new leaf'], why: 'Insertion algorithm.' },
      { t: 'match', q: 'Match each traversal to what it gives on an expression tree.', o: [['Preorder', 'Prefix (Polish)'], ['Inorder', 'Infix (with brackets)'], ['Postorder', 'Postfix (reverse Polish)'], ['Level order', 'Vertices by depth']], why: 'Definitions.' },
      { t: 'mcq', q: 'In a rooted tree, a vertex with no children is called…', o: ['A root', 'A leaf', 'An ancestor', 'A sibling'], a: 1, why: 'Definition.', no: ['No parent.', null, 'Above.', 'Same parent.'] }
    ],
    L: { scenario: 'A classmate asks why their calculator app’s “RPN mode” needs no brackets.', model: '<p>“Write the expression as a tree: operators sit above the things they act on, so (3 + 4) × 5 has × at the top, with + and 5 below it, and 3 and 4 under the +. Now read the tree <b>children first, parent last</b> — that’s a postorder walk — and you get 3 4 + 5 ×. The calculator keeps a <b>stack</b>: numbers go on top; an operator takes the top two, combines them and puts the answer back. Because the tree’s shape is already baked into the order, there’s nothing left for brackets to do.”</p>', checklist: ['Expression tree', 'Postorder', 'Postfix', 'Stack', 'No brackets needed'] },
    M: {
      myths: [['Inorder works the same on any tree.', 'It is defined for binary trees (m-ary needs a convention).', ''], ['A BST is always O(log n).', 'Only if balanced; sorted input gives a path.', ''], ['Prefix is postfix reversed.', 'Not in general: the operand order also flips.', ''], ['A full binary tree has an even number of vertices.', 'n = 2i + 1 is always odd.', ''], ['Height counts vertices.', 'It counts edges on the longest root-to-leaf path.', '']],
      sheet: { def: 'Rooted tree: hierarchy with a root. Full m-ary: exactly m children per internal vertex. BST: left < node < right. Expression tree: operators inside, operands at leaves.', flow: 'Pre: root·L·R → prefix | In: L·root·R → sorted / infix | Post: L·R·root → postfix', points: ['n = mi + 1.', 'l = (m − 1)i + 1.', 'l ≤ mʰ.', 'BST search O(h).', 'Postfix: stack, left → right.'], keywords: ['root', 'leaf', 'height', 'BST', 'postfix'], formula: 'n = mi + 1, l = (m − 1)i + 1' }
    }
  });
})();
