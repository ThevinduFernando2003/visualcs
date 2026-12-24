/* Code Lab page: editor, examples, tabs and wiring for the codelab engine. */
(function () {
  const CL = VCS.codelab, V = CL.views, $ = s => document.querySelector(s);
  const esc = CL.draw.esc;

  const EXAMPLES = [
    { id: 'bsearch', name: 'Binary search (Python)', lang: 'py', code: `def binary_search(arr, target):
    lo, hi = 0, len(arr) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if arr[mid] == target:
            return mid
        elif arr[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1

nums = [2, 3, 5, 7, 11, 13]
print(binary_search(nums, 7))` },
    { id: 'isort', name: 'Insertion sort (CLRS pseudocode)', lang: 'pseudo', code: `INSERTION-SORT(A, n)
    for i = 2 to n
        key = A[i]
        // insert A[i] into the sorted part A[1 .. i-1]
        j = i - 1
        while j > 0 and A[j] > key
            A[j + 1] = A[j]
            j = j - 1
        A[j + 1] = key` },
    { id: 'linsearch', name: 'Linear search (exam pseudocode)', lang: 'pseudo', code: `ALGORITHM LinearSearch(A, n, x)
BEGIN
    found ← FALSE
    i ← 1
    WHILE i ≤ n AND NOT found DO
        IF A[i] = x THEN
            found ← TRUE
        ELSE
            i ← i + 1
        END IF
    END WHILE
    IF found THEN
        PRINT "found at", i
    ELSE
        PRINT "not found"
    END IF
END` },
    { id: 'bubble', name: 'Bubble sort with early exit (C)', lang: 'c', code: `void bubble_sort(int a[], int n) {
    for (int i = 0; i < n - 1; i++) {
        int swapped = 0;
        for (int j = 0; j < n - 1 - i; j++) {
            if (a[j] > a[j + 1]) {
                int t = a[j];
                a[j] = a[j + 1];
                a[j + 1] = t;
                swapped = 1;
            }
        }
        if (!swapped) break;
    }
}` },
    { id: 'recursion', name: 'Recursion and mutual calls (Python)', lang: 'py', code: `def fib(n):
    if n < 2:
        return n
    return fib(n - 1) + fib(n - 2)

def is_even(n):
    if n == 0:
        return True
    return is_odd(n - 1)

def is_odd(n):
    if n == 0:
        return False
    return is_even(n - 1)

for k in range(10):
    print(k, fib(k), is_even(k))` },
    { id: 'bugs', name: 'Data-flow bugs to find (C)', lang: 'c', code: `int score(int a[], int n, int key) {
    int count, best;
    int unused = 42;
    for (int i = 0; i < n; i++) {
        if (a[i] < 0) continue;
        if (a[i] == key) count++;
        if (a[i] > 100) break;
    }
    best = count * 2;
    best = count + 1;
    return best;
    printf("never runs");
}` },
    { id: 'switch', name: 'Switch with fall-through (Java)', lang: 'c', code: `public class Grades {
    static String grade(int marks) {
        String g;
        switch (marks / 10) {
            case 10:
            case 9: g = "A"; break;
            case 8: g = "B"; break;
            case 7: g = "C"; break;
            default: g = "F";
        }
        return g;
    }
    public static void main(String[] args) {
        int total = 0;
        do {
            total += 15;
        } while (total < 100);
        System.out.println(grade(total));
    }
}` },
    { id: 'fizz', name: 'FizzBuzz with arrow functions (JavaScript)', lang: 'c', code: `const label = (i) => i % 15 === 0 ? "FizzBuzz" : i % 3 === 0 ? "Fizz" : i % 5 === 0 ? "Buzz" : String(i);

function fizzbuzz(n) {
  const out = [];
  for (let i = 1; i <= n; i++) {
    out.push(label(i));
  }
  return out.join(" ");
}

console.log(fizzbuzz(15));` },
    { id: 'gcd', name: 'Euclid gcd and multiple assignment (Go)', lang: 'c', code: `func gcd(a int, b int) int {
    for b != 0 {
        a, b = b, a % b
    }
    return a
}

func lcm(a int, b int) int {
    return a / gcd(a, b) * b
}` },
    { id: 'cse', name: 'Common subexpressions for the DAG (C)', lang: 'c', code: `int area(int a, int b, int c, int d) {
    int x = a + b;
    int y = (a + b) * c;
    int z = (a + b) * c - d;
    a = x * y;
    int w = (a + b) * c;
    return z + w;
}` },
    { id: 'classes', name: 'A class with methods (Python)', lang: 'py', code: `class Stack:
    def __init__(self):
        self.items = []

    def push(self, x):
        self.items.append(x)

    def pop(self):
        if self.is_empty():
            raise IndexError("empty stack")
        return self.items.pop()

    def is_empty(self):
        return len(self.items) == 0

def balanced(text):
    s = Stack()
    pairs = {")": "(", "]": "["}
    for ch in text:
        if ch in "([":
            s.push(ch)
        elif ch in ")]":
            if s.is_empty() or s.pop() != pairs[ch]:
                return False
    return s.is_empty()

print(balanced("(a[b])"))` },
    { id: 'repeat', name: 'REPEAT … UNTIL and CASE (pseudocode)', lang: 'pseudo', code: `PROCEDURE Menu()
    REPEAT
        INPUT choice
        CASE choice OF
            1: PRINT "add"
            2: PRINT "remove"
            OTHERWISE: PRINT "unknown"
        END CASE
    UNTIL choice = 0
END PROCEDURE` },
  ];

  const TABS = [
    ['Syntax', [['tokens', 'Tokens'], ['parse', 'Parse tree'], ['ast', 'AST']]],
    ['Control flow', [['cfg', 'CFG'], ['flow', 'Flowchart'], ['bb', 'Basic blocks'], ['dom', 'Dominator tree'], ['pdom', 'Post-dominators'], ['cdg', 'Control dependence']]],
    ['Data flow', [['ddg', 'Def–use graph'], ['pdg', 'PDG'], ['dft', 'Data-flow table'], ['dag', 'Expression DAG']]],
    ['Program', [['calls', 'Call graph'], ['tac', 'Three-address code'], ['metrics', 'Metrics']]],
    ['Translate', [['to-pseudo', 'Pseudocode'], ['to-py', 'Python'], ['to-js', 'JavaScript']]],
  ];
  const ABOUT = {
    tokens: 'The <b>lexer</b> cuts the characters into tokens: keywords, identifiers, numbers, strings and operators. Indentation-based languages (Python, CLRS-style pseudocode) also get INDENT, DEDENT and newline tokens, which the parser treats like braces and semicolons.',
    parse: 'A <b>parse tree</b> (concrete syntax tree) shows every grammar rule used to derive the expression. Precedence comes from the grammar levels: <code>E</code> handles + and −, <code>T</code> handles × and ÷, <code>F</code> is a factor. Reading the leaves left to right gives back the expression (the <i>yield</i>).',
    ast: 'The <b>abstract syntax tree</b> keeps only what matters for meaning: operators become inner nodes, operands become children, and brackets, semicolons and keywords disappear. Every language here is parsed into the same AST, which is why it can be translated.',
    cfg: 'In the <b>control-flow graph</b> each node is one statement or test and each edge is a possible next step. <span style="color:#059669">T</span>/<span style="color:#dc2626">F</span> edges leave a decision; <span style="color:#d97706">orange</span> edges are back edges that close a loop. Numbers are node ids used by the other views.',
    flow: 'The same control flow drawn as a classic <b>flowchart</b>: ovals for start and stop, diamonds for decisions, parallelograms for input and output, rectangles for processing.',
    bb: 'A <b>basic block</b> is a maximal run of statements with one way in (the first) and one way out (the last). Compilers optimise inside blocks and between them; the block graph is the CFG most textbooks draw.',
    dom: 'Node <i>d</i> <b>dominates</b> <i>n</i> if every path from the entry to <i>n</i> passes through <i>d</i>. Each node\'s parent here is its <b>immediate dominator</b>. Computed with the Cooper–Harvey–Kennedy iterative algorithm. A back edge is an edge whose target dominates its source; that is how loops are found.',
    pdom: 'Node <i>p</i> <b>post-dominates</b> <i>n</i> if every path from <i>n</i> to the exit passes through <i>p</i>: dominators on the reversed graph. Post-dominators decide control dependence.',
    cdg: 'Node <i>b</i> is <b>control dependent</b> on decision <i>a</i> when one branch of <i>a</i> forces <i>b</i> to run and another lets it be skipped. Statements that always run hang directly under the entry. This is the backbone of program slicing.',
    ddg: 'Each blue dashed arc runs from a statement that <b>defines</b> a variable to a statement that <b>uses</b> that value (a def–use chain from reaching definitions). Faint grey edges are the control flow, kept for orientation.',
    pdg: 'The <b>program dependence graph</b> puts control dependences (solid, left) and data dependences (dashed blue, right) in one picture. Two statements with no path between them in the PDG can be reordered or run in parallel.',
    dft: 'The data-flow equations solved over the CFG. <b>Reaching definitions</b> (forward): OUT = gen ∪ (IN − kill), IN = ∪ OUT of predecessors. <b>Liveness</b> (backward): live-in = use ∪ (live-out − def), live-out = ∪ live-in of successors.',
    dag: 'Within one basic block, a <b>DAG</b> merges equal subexpressions (value numbering). ♻ marks a node that is reused instead of recomputed; the labels underneath show which variables hold that value at the end of the block.',
    calls: 'The <b>call graph</b> has one node per routine and an edge for each call site. Dashed grey nodes are library or built-in calls. ↻ marks recursion: a self-loop or a cycle (a strongly connected component, found with Tarjan\'s algorithm).',
    tac: '<b>Three-address code</b> is the intermediate form a compiler generates: each instruction has at most one operator, temporaries t1, t2, … hold partial results, and every loop and if becomes labels with conditional jumps. <i>and</i>/<i>or</i> use short-circuit jumps. The table on the right shows the same code as quadruples.',
    metrics: 'Metrics computed from the graphs and tokens: <b>cyclomatic complexity</b> V(G) = E − N + 2P per routine (the number of independent paths, which is also the minimum number of tests for branch coverage), and <b>Halstead</b> measures from operator and operand counts.',
    'to-pseudo': 'The AST printed back as structured <b>pseudocode</b> (← for assignment, IF … END IF, FOR … TO …). Use it to turn real code into exam-style pseudocode.',
    'to-py': 'The AST printed as <b>Python</b>. Counted C-style loops become <code>range</code>, do-while becomes <code>while True … break</code>, and switch becomes if/elif.',
    'to-js': 'The AST printed as <b>JavaScript</b>. Python ranges become counted <code>for</code> loops, <code>//</code> becomes <code>Math.floor</code>, and <code>print</code> becomes <code>console.log</code>.',
  };

  const S = { tab: 'cfg', unit: 0, st: 'pseudo', lang: 'auto', zoom: 1, A: null, exprIdx: 0, exprText: '', block: null, hlLine: null };
  const ed = $('#cl-code'), gut = $('#cl-gut'), stage = $('#cl-stage'), pad = $('#cl-pad'), info = $('#cl-info'), warnBox = $('#cl-warn');

  // ---------- controls ----------
  $('#cl-ex').innerHTML = EXAMPLES.map(e => `<option value="${e.id}">${esc(e.name)}</option>`).join('');
  $('#cl-tabs').innerHTML = TABS.map(([g, ts]) => `<span class="grp">${g}</span>` + ts.map(([id, n]) => `<button class="chip" data-tab="${id}">${n}</button>`).join('')).join('');
  const saved = (() => { try { return JSON.parse(localStorage.getItem('vcs-codelab') || 'null'); } catch (e) { return null; } })();
  const fromHash = () => { const h = location.hash.slice(1); if (h && TABS.some(([, ts]) => ts.some(([id]) => id === h))) S.tab = h; };
  fromHash();
  if (saved && saved.code) { ed.value = saved.code; S.lang = saved.lang || 'auto'; S.st = saved.st || 'pseudo'; } else loadExample(EXAMPLES[0].id, true);
  $('#cl-lang').value = S.lang; $('#cl-st').value = S.st;

  function loadExample(id, quiet) { const e = EXAMPLES.find(x => x.id === id); if (!e) return; ed.value = e.code; S.lang = 'auto'; $('#cl-lang').value = 'auto'; S.unit = 0; S.exprIdx = 0; S.block = null; if (!quiet) run(); }
  $('#cl-ex').addEventListener('change', e => { loadExample(e.target.value); if (e.target.value === 'cse') setTab('dag'); if (e.target.value === 'bugs') setTab('ddg'); if (e.target.value === 'recursion' || e.target.value === 'classes') setTab('calls'); });
  $('#cl-lang').addEventListener('change', e => { S.lang = e.target.value; run(); });
  $('#cl-st').addEventListener('change', e => { S.st = e.target.value; run(); });
  $('#cl-unit').addEventListener('change', e => { S.unit = +e.target.value; S.block = null; render(); });
  $('#cl-tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) setTab(b.dataset.tab); });
  function setTab(t) { S.tab = t; history.replaceState(null, '', '#' + t); render(); }
  window.addEventListener('hashchange', () => { fromHash(); render(); });
  let timer = null;
  ed.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(run, 350); gutter(); });
  ed.addEventListener('scroll', () => { gut.scrollTop = ed.scrollTop; });
  ed.addEventListener('keydown', e => { if (e.key === 'Tab') { e.preventDefault(); const s = ed.selectionStart, en = ed.selectionEnd; ed.setRangeText('    ', s, en, 'end'); ed.dispatchEvent(new Event('input')); } });
  const setZoom = z => { S.zoom = Math.max(0.25, Math.min(3, z)); pad.style.transform = `scale(${S.zoom})`; const svg = pad.querySelector('svg'); if (svg) { pad.style.width = (svg.getAttribute('width') * S.zoom + 30) + 'px'; pad.style.height = (svg.getAttribute('height') * S.zoom + 30) + 'px'; } $('#cl-z').textContent = Math.round(S.zoom * 100) + '%'; };
  $('#cl-zin').addEventListener('click', () => setZoom(S.zoom * 1.2));
  $('#cl-zout').addEventListener('click', () => setZoom(S.zoom / 1.2));
  $('#cl-zfit').addEventListener('click', () => fit());
  $('#cl-z').addEventListener('click', () => setZoom(1));
  function fit() { const svg = pad.querySelector('svg'); if (!svg) return setZoom(1); const w = +svg.getAttribute('width'), h = +svg.getAttribute('height'); const W = stage.clientWidth - 30, H = Math.max(380, stage.clientHeight - 30); setZoom(Math.min(1.25, W / w, Math.max(H / h, 0.55 * W / w))); }
  $('#cl-dl').addEventListener('click', () => {
    const svg = pad.querySelector('svg'), txt = pad.querySelector('pre');
    let blob, name;
    if (svg) { const css = [...document.styleSheets].flatMap(s => { try { return [...s.cssRules].map(r => r.cssText).filter(t => t.includes('.cl-')); } catch (e) { return []; } }).join('\n'); const cs = getComputedStyle(document.body); const vars = ['--text', '--muted', '--surface', '--border-strong', '--font', '--mono'].map(v => `${v}:${cs.getPropertyValue(v)}`).join(';'); const s = svg.outerHTML.replace('<defs>', `<style>svg{${vars}}${css}</style><defs>`); blob = new Blob([s], { type: 'image/svg+xml' }); name = `codelab-${S.tab}.svg`; }
    else if (txt) { blob = new Blob([txt.textContent], { type: 'text/plain' }); name = `codelab-${S.tab}.txt`; }
    else return;
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  });
  stage.addEventListener('wheel', e => { if (!e.ctrlKey) return; e.preventDefault(); setZoom(S.zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1)); }, { passive: false });
  // drag to pan
  let drag = null;
  stage.addEventListener('pointerdown', e => { if (e.target.closest('.cl-node, select, input, button, a')) return; drag = { x: e.clientX, y: e.clientY, l: stage.scrollLeft, t: stage.scrollTop }; stage.style.cursor = 'grabbing'; });
  window.addEventListener('pointermove', e => { if (!drag) return; stage.scrollLeft = drag.l - (e.clientX - drag.x); stage.scrollTop = drag.t - (e.clientY - drag.y); });
  window.addEventListener('pointerup', () => { drag = null; stage.style.cursor = ''; });

  // ---------- gutter and line highlight ----------
  function gutter() {
    const n = ed.value.split('\n').length, errs = new Set(((S.A && S.A.parsed.errors) || []).map(e => e.line));
    const warns = new Set(); if (S.A) S.A.units.forEach(u => u.flow.warn.forEach(w => w.line && warns.add(w.line)));
    gut.innerHTML = Array.from({ length: n }, (_, i) => `<span data-l="${i + 1}" class="${errs.has(i + 1) ? 'err' : warns.has(i + 1) ? 'w' : ''}${S.hlLine === i + 1 ? ' on' : ''}">${i + 1}</span>`).join('');
    gut.scrollTop = ed.scrollTop;
  }
  gut.addEventListener('click', e => { const s = e.target.closest('[data-l]'); if (!s) return; const l = +s.dataset.l; S.hlLine = S.hlLine === l ? null : l; markLine(S.hlLine, true); gutter(); });
  function markLine(l, fromGutter) {
    gut.querySelectorAll('span').forEach(s => s.classList.toggle('on', +s.dataset.l === l));
    const svg = pad.querySelector('svg');
    if (svg) { const hits = svg.querySelectorAll(`.cl-node[data-line="${l}"]`); svg.classList.toggle('cl-focus', !!l && hits.length > 0); svg.querySelectorAll('.cl-node').forEach(n => n.classList.toggle('hl', !!l && +n.dataset.line === l)); if (fromGutter && hits[0]) hits[0].scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' }); }
    pad.querySelectorAll('[data-line]').forEach(x => { if (!x.closest('svg')) x.classList.toggle('cl-hl', !!l && +x.dataset.line === l); });
    if (l && !fromGutter) { const line = ed.value.split('\n')[l - 1]; $('#cl-status').textContent = `line ${l}: ${line ? line.trim() : ''}`; }
  }
  pad.addEventListener('mouseover', e => { const n = e.target.closest('[data-line]'); if (n && n.dataset.line) markLine(+n.dataset.line); });
  pad.addEventListener('mouseleave', () => { markLine(S.hlLine); $('#cl-status').textContent = ''; });
  pad.addEventListener('click', e => {
    const n = e.target.closest('.cl-node[data-line]');
    if (n) { const l = +n.dataset.line, lines = ed.value.split('\n'); let pos = 0; for (let k = 0; k < l - 1; k++) pos += lines[k].length + 1; ed.focus(); ed.setSelectionRange(pos, pos + (lines[l - 1] || '').length); const lh = parseFloat(getComputedStyle(ed).lineHeight) || 18; ed.scrollTop = Math.max(0, (l - 4) * lh); }
    const ex = e.target.closest('[data-expr]'); if (ex) { S.exprIdx = +ex.dataset.expr; S.exprText = ''; render(); }
  });

  // ---------- analysis ----------
  function run() {
    const t0 = performance.now();
    try { S.A = CL.analyze(ed.value, S.lang, S.st); } catch (err) { S.A = null; warnBox.innerHTML = `<div class="e">Internal error: ${esc(err.message)}</div>`; return; }
    S.ms = performance.now() - t0;
    try { localStorage.setItem('vcs-codelab', JSON.stringify({ code: ed.value, lang: S.lang, st: S.st })); } catch (e) { }
    if (S.unit >= S.A.units.length) S.unit = 0;
    $('#cl-unit').innerHTML = S.A.units.map((u, i) => `<option value="${i}">${esc(u.unit.name)} — V(G) ${u.ctrl.cyclomatic}</option>`).join('') || '<option>(no code)</option>';
    $('#cl-unit').value = S.unit;
    const names = { py: 'Python', c: 'C-family (C, C++, Java, JavaScript, Go, …)', pseudo: 'pseudocode' };
    $('#cl-det').textContent = `${S.lang === 'auto' ? 'detected' : 'parsing as'}: ${names[S.A.lang]} · ${S.A.parsed.tokens.length - 1} tokens · ${S.A.units.length} routine${S.A.units.length === 1 ? '' : 's'} · ${S.ms.toFixed(0)} ms`;
    const W = [];
    S.A.parsed.errors.forEach(e => W.push(`<div class="e">✖ line ${e.line}: ${esc(e.msg)} — that statement is kept as a ⚠ node so the rest still analyses.</div>`));
    S.A.units.forEach(u => u.flow.warn.forEach(w => W.push(`<div class="w">⚠ <a data-goto="${w.line || ''}">${w.line ? 'line ' + w.line : ''}</a> ${esc(u.unit.name)}: ${esc(w.msg)}</div>`)));
    warnBox.innerHTML = W.length ? W.join('') : '<div class="ok">✔ Parsed cleanly. No unreachable code, dead stores or uninitialised uses found.</div>';
    gutter(); render();
  }
  warnBox.addEventListener('click', e => { const a = e.target.closest('[data-goto]'); if (!a || !a.dataset.goto) return; S.hlLine = +a.dataset.goto; gutter(); markLine(S.hlLine, true); });

  function kv(pairs) { return pairs.map(([k, v]) => `<span class="kv">${k}: <b>${v}</b></span>`).join(''); }
  function render() {
    document.querySelectorAll('#cl-tabs [data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === S.tab));
    const A = S.A; if (!A) return;
    const U = A.units[S.unit];
    let html = '', facts = '', svgMode = true, extraTool = '';
    const needUnit = ['cfg', 'flow', 'bb', 'dom', 'pdom', 'cdg', 'ddg', 'pdg', 'dft', 'dag', 'tac'].includes(S.tab);
    $('#cl-unit-row').style.display = needUnit ? '' : 'none';
    if (needUnit && !U) { pad.innerHTML = '<p class="muted">Type some code on the left.</p>'; info.innerHTML = ABOUT[S.tab]; return; }
    try {
      switch (S.tab) {
        case 'tokens': html = V.tokens(A.parsed); svgMode = false; facts = kv([['tokens', A.parsed.tokens.length - 1], ['lines', ed.value.split('\n').length]]); break;
        case 'parse': {
          const exprs = CL.allExprs(A.parsed.body);
          let e = null, err = '';
          if (S.exprText.trim()) { const p = CL.parse(S.exprText, A.lang === 'py' ? 'py' : A.lang); const s = p.body[0]; e = s && (s.T === 'Expr' ? s.e : s.T === 'Assign' ? s.v : null); if (!e || p.errors.length) err = 'Could not read that as one expression.'; }
          if (!e && exprs.length) e = exprs[Math.min(S.exprIdx, exprs.length - 1)].e;
          extraTool = `<label for="cl-expr">Expression</label><select id="cl-expr">${exprs.map((x, i) => `<option value="${i}"${i === S.exprIdx && !S.exprText ? ' selected' : ''}>line ${x.line} · ${esc(V.cut(CL.exprStr(x.e, S.st), 40))}</option>`).join('')}</select><input type="text" id="cl-expr-t" placeholder="or type one, e.g. a + b * (c - 2)" value="${esc(S.exprText)}" size="26">`;
          if (!e) { html = `<p class="muted">${err || 'No expression found. Type one in the box above.'}</p>`; svgMode = false; break; }
          const r = V.parseTree(e, S.st); html = r.svg;
          facts = kv([['start symbol', r.start], ['nodes', r.count], ['height', r.depth - 1], ['yield', esc(r.yield)]]) + `<div class="muted" style="margin-top:.4rem;font-size:.84rem">Grammar used: ${CL.parseTree(e, S.st).grammar.map(esc).join(' · ')}</div>` + (err ? `<div class="w">${err}</div>` : '');
          break;
        }
        case 'ast': { const r = V.ast(A.parsed); html = r.svg; facts = kv([['nodes', r.count], ['depth', r.depth - 1]]); break; }
        case 'cfg': case 'flow': { const r = V.cfg(U, S.tab); html = r.svg; const c = U.ctrl; facts = kv([['N (nodes)', c.N], ['E (edges)', c.E], ['P (parts)', c.P], ['V(G) = E − N + 2P', `${c.E} − ${c.N} + ${2 * c.P} = ${c.cyclomatic}`], ['decisions + 1', c.decisions + 1], ['loops', c.loops.length], ['crossings', r.crossings]]); break; }
        case 'bb': { const r = V.blocks(U); html = r.svg; const nb = U.bb.blocks.length, eb = U.bb.edges.length; facts = kv([['blocks', nb], ['block edges', eb], ['V(G) on blocks', eb - nb + 2 * U.ctrl.P]]); break; }
        case 'dom': case 'pdom': { const r = V.domTree(U, S.tab === 'pdom'); html = r.svg; const c = U.ctrl; facts = S.tab === 'dom' ? kv([['iterations to converge', c.rounds], ['back edges', c.loops.map(l => `${l.latch}→${l.header}`).join(', ') || 'none'], ['natural loops', c.loops.map(l => `header ${l.header}: {${l.body.join(', ')}}`).join('; ') || 'none']]) + `<div class="muted" style="margin-top:.3rem;font-size:.84rem">Dominance frontiers (where φ-functions go in SSA): ${U.cfg.nodes.filter(n => c.DF[n.id].length).map(n => `DF(${n.id}) = {${c.DF[n.id].join(', ')}}`).join(' · ') || 'all empty'}</div>` : kv([['exit', U.cfg.exit]]); break; }
        case 'cdg': { const r = V.cdg(U); html = r.svg; facts = kv([['control dependences', U.ctrl.cd.filter(e => e.to !== U.cfg.exit).length]]); break; }
        case 'ddg': case 'pdg': { const r = V.ddg(U, S.tab === 'pdg'); html = r.svg; facts = kv([['def–use chains', U.flow.du.length], ['variables', U.flow.locals.join(', ') || '—'], ['warnings', U.flow.warn.length]]); break; }
        case 'dft': html = V.flowTable(U); svgMode = false; break;
        case 'dag': {
          const B = U.bb.blocks.filter(b => b.nodes.some(i => U.cfg.nodes[i].stmt || U.cfg.nodes[i].expr));
          if (S.block == null || !B.some(b => b.id === S.block)) S.block = B.length ? B.reduce((a, b) => b.nodes.length > a.nodes.length ? b : a).id : 0;
          extraTool = `<label for="cl-blk">Block</label><select id="cl-blk">${B.map(b => `<option value="${b.id}"${b.id === S.block ? ' selected' : ''}>${b.name} (${b.nodes.length} stmt)</option>`).join('')}</select>`;
          const r = V.dag(U, S.block); html = r.svg; if (r.info) facts = kv([['DAG nodes', r.info.nodes.length], ['tree nodes without sharing', r.info.treeSize], ['shared subexpressions', r.info.reused.length]]);
          break;
        }
        case 'calls': { const r = V.calls(A); html = r.svg; const C = A.callGraph; facts = kv([['routines', C.nodes.filter(n => !n.ext).length], ['external', C.nodes.filter(n => n.ext).length], ['call edges', C.edges.length], ['recursive groups', C.sccs.map(s => '{' + s.map(i => C.nodes[i].short).join(', ') + '}').join(' ') || 'none']]); break; }
        case 'tac': { const r = V.tac(U); html = r.html; svgMode = false; facts = kv([['instructions', r.info.count], ['temporaries', r.info.temps], ['labels', r.info.labels]]); break; }
        case 'metrics': html = V.metrics(A); svgMode = false; break;
        case 'to-pseudo': case 'to-py': case 'to-js': { const st = S.tab.slice(3); html = `<pre class="cl-code">${esc(CL.toLang(A.parsed.body, st))}</pre>`; svgMode = false; extraTool = `<button class="btn btn-sm" id="cl-copy">Copy</button><button class="btn btn-sm" id="cl-use">Load into the editor</button>`; break; }
      }
    } catch (err) { html = `<p class="e">Could not draw this view: ${esc(err.message)}</p>`; svgMode = false; }
    pad.innerHTML = html;
    $('#cl-extra').innerHTML = extraTool;
    $('#cl-ztools').style.display = svgMode ? '' : 'none';
    info.innerHTML = `<h4>${TABS.flatMap(([, t]) => t).find(([id]) => id === S.tab)[1]}</h4>${ABOUT[S.tab]}${facts ? `<div style="margin-top:.5rem">${facts}</div>` : ''}`;
    if (svgMode) { pad.style.transform = ''; fit(); } else { pad.style.transform = ''; pad.style.width = ''; pad.style.height = ''; }
    const ex = $('#cl-expr'); if (ex) ex.addEventListener('change', e => { S.exprIdx = +e.target.value; S.exprText = ''; render(); });
    const et = $('#cl-expr-t'); if (et) et.addEventListener('change', e => { S.exprText = e.target.value; render(); });
    const bk = $('#cl-blk'); if (bk) bk.addEventListener('change', e => { S.block = +e.target.value; render(); });
    const cp = $('#cl-copy'); if (cp) cp.addEventListener('click', () => { navigator.clipboard && navigator.clipboard.writeText(pad.textContent); cp.textContent = 'Copied'; });
    const us = $('#cl-use'); if (us) us.addEventListener('click', () => { ed.value = pad.textContent; S.lang = 'auto'; $('#cl-lang').value = 'auto'; run(); });
    if (S.hlLine) markLine(S.hlLine);
  }
  run();
})();
