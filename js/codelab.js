/* VisualCS Code Lab engine — turns source code into trees and graphs.
   Front ends: C-family (C, C++, Java, JavaScript/TypeScript, C#, Go, Kotlin, Rust-style), Python, and pseudocode (CLRS-style indentation or IF … END IF / ← style), all producing one AST.
   Analyses: tokens, expression parse trees, AST, statement and basic-block control-flow graphs, dominator and post-dominator trees, natural loops, dominance frontiers,
   reaching definitions, liveness, def–use (data dependence) and control dependence graphs, call graph, expression DAGs per basic block, three-address code, metrics,
   and translation to pseudocode, Python and JavaScript. No DOM use: everything returns plain data or SVG strings, so it also runs in Node. */
(function () {
  const root = typeof window !== 'undefined' ? window : globalThis;
  const VCS = root.VCS = root.VCS || {};

  /* ---------------------------------------------------------------- lexer */
  const OPS = ['>>>=', '<<=', '>>=', '**=', '//=', '===', '!==', '...', '->', '=>', '==', '!=', '<=', '>=', '&&', '||', '++', '--', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<', '>>', '**', '//', '::', ':=', '<-', '..', '←', '≤', '≥', '≠', '×', '÷', '−', '+', '-', '*', '/', '%', '=', '<', '>', '!', '&', '|', '^', '~', '?', ':', '.', ',', ';', '(', ')', '[', ']', '{', '}', '@', '\\'];
  const ID0 = /[A-Za-z_$\u00C0-\u024F\u0370-\u03FF]/, ID1 = /[\w$\u00C0-\u024F\u0370-\u03FF]/;
  function lex(src, lang) {
    src = String(src).replace(/\r\n?/g, '\n').replace(/\t/g, '    ');
    const T = [], ind = lang !== 'c', stack = [0], n = src.length;
    let i = 0, line = 1, depth = 0, bol = true;
    const push = (t, v, l) => T.push({ t, v, line: l || line });
    const lineEnd = j => { const k = src.indexOf('\n', j); return k < 0 ? n : k; };
    const isComment = j => (lang === 'py' && src[j] === '#') || (lang !== 'py' && src.startsWith('//', j)) || (lang !== 'py' && src.startsWith('/*', j)) || (lang === 'pseudo' && (src[j] === '#' || src[j] === '▷'));
    while (i < n) {
      if (bol) {
        bol = false; let w = 0, j = i; while (src[j] === ' ') { w++; j++; } i = j;
        if (lang === 'c' && src[i] === '#') { i = lineEnd(i); continue; }
        const blank = i >= n || src[i] === '\n' || (isComment(i) && !src.startsWith('/*', i));
        if (!blank && ind && depth === 0) {
          if (w > stack[stack.length - 1]) { stack.push(w); push('indent', ''); }
          else { while (stack.length > 1 && w < stack[stack.length - 1]) { stack.pop(); push('dedent', ''); } if (w > stack[stack.length - 1]) { stack.push(w); push('indent', ''); } }
        }
        continue;
      }
      const c = src[i];
      if (c === '\n') { if (ind && depth === 0 && T.length && !['nl', 'indent', 'dedent'].includes(T[T.length - 1].t)) push('nl', ''); line++; i++; bol = true; continue; }
      if (c === ' ') { i++; continue; }
      if (c === '\\' && src[i + 1] === '\n') { i += 2; line++; continue; }
      if (isComment(i)) {
        if (src.startsWith('/*', i)) { const k = src.indexOf('*/', i + 2), e = k < 0 ? n : k + 2; for (let q = i; q < e; q++) if (src[q] === '\n') line++; i = e; continue; }
        i = lineEnd(i); continue;
      }
      if (c === '"' || c === "'" || c === '`') {
        const l0 = line, triple = lang === 'py' && src.startsWith(c.repeat(3), i), q = triple ? c.repeat(3) : c; let j = i + q.length, s = '';
        while (j < n && !src.startsWith(q, j)) { if (src[j] === '\\' && j + 1 < n) { s += src[j] + src[j + 1]; j += 2; continue; } if (src[j] === '\n') { line++; if (!triple && c !== '`') break; } s += src[j++]; }
        i = Math.min(n, j + q.length); push('str', s, l0); continue;
      }
      if (lang === 'py' && /[rbfRBF]/.test(c) && (src[i + 1] === '"' || src[i + 1] === "'")) { i++; continue; }
      const num = /^(0[xX][0-9a-fA-F_]+|0[bB][01_]+|\d[\d_]*\.?\d*(?:[eE][+-]?\d+)?|\.\d+(?:[eE][+-]?\d+)?)[fFlLuUdDjJ]*/.exec(src.slice(i, i + 40));
      if (num && !(num[0] === '.' )) { if (src.startsWith('..', i + num[1].length - 1) && num[1].endsWith('.')) { const k = num[1].slice(0, -1); push('num', k); i += k.length; continue; } push('num', num[1].replace(/_/g, '')); i += num[0].length; continue; }
      if (ID0.test(c)) {
        let j = i + 1; while (j < n && ID1.test(src[j])) j++;
        if (lang === 'pseudo') while (src[j] === '-' && /[A-Z]/.test(src[j + 1] || '') && /^[A-Z][A-Z0-9-]*$/.test(src.slice(i, j))) { j++; while (j < n && ID1.test(src[j])) j++; }
        push('id', src.slice(i, j)); i = j; continue;
      }
      let op = OPS.find(o => src.startsWith(o, i));
      if (op === '<-' && lang !== 'pseudo') op = '<';
      if (op === '..' && lang === 'c' && !src.startsWith('...', i)) op = '.';
      if (!op) op = c;
      if ('([{'.includes(op)) depth++; else if (')]}'.includes(op)) depth = Math.max(0, depth - 1);
      push('op', op === '−' ? '-' : op); i += op.length;
    }
    if (ind) { if (T.length && !['nl', 'indent', 'dedent'].includes(T[T.length - 1].t)) push('nl', ''); while (stack.length > 1) { stack.pop(); push('dedent', ''); } }
    push('eof', '');
    return T;
  }

  /** Guess the language of a snippet: 'py', 'pseudo' or 'c'. */
  function detect(src) {
    const s = String(src);
    if (/←|<-\s*\S|:=/.test(s) && !/[{};]\s*$/m.test(s)) return 'pseudo';
    if (/^\s*(ALGORITHM|PROCEDURE|FUNCTION|BEGIN)\b/m.test(s) || /\b(END\s*(IF|WHILE|FOR|FUNCTION|PROCEDURE|ALGORITHM)|ENDIF|ENDWHILE|ENDFOR)\b/i.test(s) || /\bTHEN\b/.test(s) || /^\s*(for|while)\b[^{(\n]*\b(to|do)\s*$/im.test(s)) return 'pseudo';
    let py = 0, c = 0;
    py += (s.match(/^\s*(def|class)\s+\w+.*:\s*(#.*)?$/gm) || []).length * 3 + (s.match(/^\s*(if|elif|else|while|for|try|except|with)\b.*:\s*(#.*)?$/gm) || []).length * 2 + (s.match(/\b(elif|None|True|False|self)\b/g) || []).length;
    c += (s.match(/[{};]\s*$/gm) || []).length * 2 + (s.match(/\b(function|var|let|const|int|void|public|static|return\s+[^\n]*;)\b/g) || []).length;
    if (/^\s*[A-Z][A-Z0-9-]*\s*\([^)]*\)\s*$/m.test(s) && !/[{};]/.test(s) && py === 0) return 'pseudo';
    return py > c ? 'py' : 'c';
  }

  /* ---------------------------------------------------------------- parser */
  const N = (T, props, line) => Object.assign({ T, line }, props);
  const ASSIGN_OPS = new Set(['=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<=', '>>=', '>>>=', '**=', '//=', '←', '<-', ':=']);
  const CANON = { '&&': 'and', '||': 'or', '!': 'not', '===': '==', '!==': '!=', '≤': '<=', '≥': '>=', '≠': '!=', '×': '*', '÷': '/', mod: '%', div: '//', and: 'and', or: 'or', not: 'not' };
  const canon = (op, lang) => (lang === 'pseudo' && op === '^') ? '**' : (lang === 'pseudo' && op === '=') ? '==' : (CANON[op.toLowerCase ? op.toLowerCase() : op] || op);
  const TYPEKW = new Set(['int', 'long', 'short', 'float', 'double', 'char', 'bool', 'boolean', 'void', 'unsigned', 'signed', 'String', 'string', 'size_t', 'byte', 'Integer', 'Double', 'Float', 'Long', 'Boolean', 'Character', 'Object', 'uint', 'int32', 'int64', 'uint8', 'u8', 'u32', 'u64', 'i32', 'i64', 'f32', 'f64', 'usize', 'decimal', 'var', 'auto']);
  const MODS = new Set(['public', 'private', 'protected', 'static', 'final', 'abstract', 'virtual', 'inline', 'extern', 'constexpr', 'async', 'export', 'default', 'override', 'synchronized', 'native', 'transient', 'volatile', 'unsafe', 'pub', 'internal', 'sealed', 'readonly', 'mut', 'register']);
  const CTRL = new Set(['if', 'while', 'for', 'switch', 'catch', 'return', 'else', 'do', 'try', 'new', 'throw', 'case', 'sizeof', 'delete', 'typeof', 'await', 'yield', 'foreach', 'using', 'lock']);
  const FNKW = new Set(['function', 'func', 'fn', 'fun', 'def']);
  const PS_END = new Set(['end', 'endif', 'endwhile', 'endfor', 'else', 'elseif', 'elif', 'until', 'next', 'endfunction', 'endprocedure', 'endalgorithm', 'endloop', 'endcase', 'loop', 'endtry', 'catch', 'except', 'finally']);

  class Parser {
    constructor(toks, lang) { this.k = toks; this.p = 0; this.lang = lang; this.errors = []; }
    peek(o = 0) { return this.k[Math.min(this.p + o, this.k.length - 1)]; }
    get cur() { return this.peek(0); }
    next() { const t = this.k[this.p]; if (this.p < this.k.length - 1) this.p++; return t; }
    word(t) { return t.t === 'id' ? (this.lang === 'pseudo' ? t.v.toLowerCase().replace(/-/g, '') : t.v) : t.t === 'op' ? t.v : null; }
    is(v, o = 0) { const t = this.peek(o); return (t.t === 'op' || t.t === 'id') && this.word(t) === v; }
    isAny(set, o = 0) { const w = this.word(this.peek(o)); return w != null && set.has(w); }
    accept(v) { return this.is(v) ? this.next() : null; }
    expect(v) { const t = this.accept(v); if (!t) this.fail(`expected '${v}' but found ${this.desc(this.cur)}`); return t; }
    desc(t) { return t.t === 'eof' ? 'end of input' : t.t === 'nl' ? 'end of line' : t.t === 'indent' ? 'an indented block' : t.t === 'dedent' ? 'end of block' : `'${t.v}'`; }
    fail(m, t) { const e = new SyntaxError(m); e.line = (t || this.cur).line; throw e; }
    eof() { return this.cur.t === 'eof'; }
    skipNl() { while (this.cur.t === 'nl' || (this.lang === 'c' && this.is(';'))) this.next(); }
    endStmt() { if (this.lang === 'c') { this.accept(';'); return; } this.accept(';'); if (this.cur.t === 'nl') this.next(); else if (!['eof', 'dedent'].includes(this.cur.t) && !this.isAny(PS_END)) this.fail(`unexpected ${this.desc(this.cur)}`); }
    /** Skip to a safe point after an error and return the skipped source as a raw statement. */
    recover(e, l0) {
      this.errors.push({ line: e.line || l0, msg: e.message });
      const parts = [], startLine = this.cur.line; let guard = 0;
      while (!this.eof() && guard++ < 500) {
        const t = this.cur;
        if (this.lang === 'c') { if (t.v === ';' && t.t === 'op') { this.next(); break; } if (t.v === '}' && t.t === 'op') break; if (t.line > startLine && parts.length && (t.v === '{' || t.v === '}')) break; }
        else { if (t.t === 'nl') { this.next(); break; } if (t.t === 'dedent' || t.t === 'indent') break; }
        parts.push(t.v); this.next();
      }
      return N('RawS', { text: parts.join(' ').slice(0, 60) || '?' }, l0);
    }

    /* ----- expressions ----- */
    expr() { return this.ternary(); }
    exprList() { const first = this.expr(); if (!this.is(',') || this.lang === 'c') return first; const items = [first]; while (this.accept(',')) { if (this.cur.t === 'nl' || this.is('=') || this.is(')') || this.is(':')) break; items.push(this.expr()); } return N('Tuple', { items }, first.line); }
    ternary() {
      const l = this.cur.line; let e = this.or();
      if (this.lang !== 'py' && this.is('?')) { this.next(); const a = this.ternary(); this.expect(':'); const b = this.ternary(); e = N('Tern', { c: e, a, b }, l); }
      else if (this.lang === 'py' && this.is('if') && !this.noTern) { this.next(); const c = this.or(); this.expect('else'); const b = this.ternary(); e = N('Tern', { c, a: e, b }, l); }
      if (this.lang === 'c' && this.cur.t === 'op' && ASSIGN_OPS.has(this.cur.v) && !['←', '<-', ':='].includes(this.cur.v) && this.assignable(e)) { const op = this.next().v; const v = this.ternary(); e = N('Asg', { op, t: e, v }, l); }
      return e;
    }
    binLevel(next, ops) { let e = next(); for (;;) { const t = this.cur, w = this.word(t); if (w == null || !ops.includes(w) || (t.t === 'id' && !['and', 'or', 'mod', 'div', 'in', 'is', 'not', 'xor'].includes(w))) return e; if (w === 'not' && !this.is('in', 1)) return e; this.next(); let op = w; if (w === 'not') { this.next(); op = 'not in'; } else if (w === 'is' && this.accept('not')) op = 'is not'; const r = next(); e = N('Bin', { op: canon(op, this.lang), l: e, r }, t.line); } }
    or() { return this.binLevel(() => this.and(), ['||', 'or']); }
    and() { return this.binLevel(() => this.not(), ['&&', 'and']); }
    not() { if (this.lang !== 'c' && this.is('not')) { const t = this.next(); return N('Un', { op: 'not', e: this.not() }, t.line); } return this.cmp(); }
    cmp() { const ops = ['==', '!=', '===', '!==', '<', '>', '<=', '>=', '≤', '≥', '≠']; if (this.lang === 'pseudo') ops.push('='); if (this.lang === 'py') ops.push('in', 'not', 'is'); if (this.lang === 'pseudo') ops.push('in'); return this.binLevel(() => this.bor(), ops); }
    bor() { return this.binLevel(() => this.bxor(), ['|']); }
    bxor() { return this.binLevel(() => this.band(), this.lang === 'pseudo' ? ['xor'] : ['^']); }
    band() { return this.binLevel(() => this.shift(), ['&']); }
    shift() { return this.binLevel(() => this.range(), ['<<', '>>']); }
    range() { const e = this.add(); if (this.lang !== 'py' && this.is('..')) { const t = this.next(); return N('Range', { a: e, b: this.add() }, t.line); } return e; }
    add() { return this.binLevel(() => this.mul(), ['+', '-']); }
    mul() { return this.binLevel(() => this.unary(), ['*', '/', '%', '//', '×', '÷', 'mod', 'div']); }
    unary() {
      const t = this.cur, w = this.word(t);
      if (t.t === 'op' && ['-', '+', '!', '~'].includes(w)) { this.next(); const e = this.unary(); if (w === '-' && e.T === 'Num') return N('Num', { v: '-' + e.v }, t.line); return N('Un', { op: canon(w, this.lang), e }, t.line); }
      if (t.t === 'op' && (w === '++' || w === '--')) { this.next(); return N('Upd', { op: w, pre: true, e: this.unary() }, t.line); }
      if (this.lang === 'c' && t.t === 'op' && (w === '*' || w === '&')) { this.next(); return N('Un', { op: w === '*' ? 'deref' : 'addr', e: this.unary() }, t.line); }
      if (this.lang === 'c' && t.t === 'id' && ['await', 'typeof', 'sizeof', 'delete', 'void'].includes(w) && !this.is('(', 1) || (this.lang === 'c' && t.t === 'id' && ['await', 'typeof'].includes(w))) { this.next(); return N('Un', { op: w, e: this.unary() }, t.line); }
      if (this.lang === 'c' && this.is('(') && this.peek(1).t === 'id' && TYPEKW.has(this.peek(1).v) && this.is(')', 2)) { this.next(); const ty = this.next().v; this.next(); return N('Un', { op: `(${ty})`, e: this.unary() }, t.line); }
      return this.power();
    }
    power() { const e = this.postfix(); const w = this.word(this.cur); if (this.cur.t === 'op' && (w === '**' || (this.lang === 'pseudo' && w === '^'))) { const t = this.next(); return N('Bin', { op: '**', l: e, r: this.unary() }, t.line); } return e; }
    args(close) { const a = []; this.skipNlIn(); while (!this.is(close)) { this.skipNlIn(); if (this.is('*') || this.is('**') || this.is('...')) this.next(); let e = this.expr(); if (this.lang === 'py' && this.is('for')) e = this.comp(e); if (this.is('=') && e.T === 'Name' && this.lang !== 'pseudo') { this.next(); e = this.expr(); } else if (this.is(':') && this.lang !== 'py' && e.T === 'Name') { this.next(); e = this.expr(); } a.push(e); this.skipNlIn(); if (!this.accept(',')) break; this.skipNlIn(); } this.expect(close); return a; }
    skipNlIn() { while (['nl', 'indent', 'dedent'].includes(this.cur.t)) this.next(); }
    postfix() {
      let e = this.primary();
      for (;;) {
        const t = this.cur;
        if (this.is('(') ) { this.next(); e = N('Call', { f: e, args: this.args(')') }, t.line); }
        else if (this.is('[')) { this.next(); this.skipNlIn(); let i; if (this.lang === 'py' && this.is(':')) i = this.slice(null); else { i = this.expr(); if (this.lang === 'py' && this.is(':')) i = this.slice(i); else while (this.accept(',')) i = N('Tuple', { items: [].concat(i.T === 'Tuple' ? i.items : [i], [this.expr()]) }, t.line); } this.skipNlIn(); this.expect(']'); e = N('Idx', { o: e, i }, t.line); }
        else if (this.is('.') || this.is('->') || this.is('::') || this.is('?.')) { this.next(); const p = this.next(); e = N('Mem', { o: e, p: p.v }, t.line); }
        else if (this.lang === 'c' && t.t === 'op' && (t.v === '++' || t.v === '--')) { this.next(); e = N('Upd', { op: t.v, pre: false, e }, t.line); }
        else if (this.lang === 'c' && this.is('!') && (this.is('.', 1) || this.is(')', 1) || this.is(';', 1))) { this.next(); }
        else if (this.lang === 'c' && this.is('<') && e.T === 'Name' && this.genericAhead()) { this.skipGeneric(); }
        else return e;
      }
    }
    slice(lo) { this.expect(':'); const hi = this.is(']') || this.is(':') ? null : this.expr(); let step = null; if (this.accept(':')) step = this.is(']') ? null : this.expr(); return N('Slice', { lo, hi, step }, this.cur.line); }
    genericAhead() { let d = 0, j = this.p; for (; j < this.p + 30; j++) { const t = this.k[j]; if (!t || t.t === 'eof') return false; if (t.v === '<') d++; else if (t.v === '>') { d--; if (!d) break; } else if (t.v === '>>') { d -= 2; if (d <= 0) break; } else if (!(t.t === 'id' || t.v === ',' || t.v === '.' || t.v === '[' || t.v === ']' || t.v === '?' || t.v === '::')) return false; } const after = this.k[j + 1]; return !!after && (after.v === '(' || after.v === '::' || after.v === '.'); }
    skipGeneric() { let d = 0; do { const t = this.next(); if (t.v === '<') d++; else if (t.v === '>') d--; else if (t.v === '>>') d -= 2; } while (d > 0 && !this.eof()); }
    comp(elt) { const l = this.cur.line; this.expect('for'); const v = this.targetList(); this.expect('in'); const it = this.or(); let c = null; if (this.accept('if')) c = this.or(); const e = N('Comp', { elt, v, it, c }, l); if (this.is('for')) return this.comp(e); return e; }
    targetList() { const items = [this.postfixTarget()]; while (this.accept(',')) { if (this.is('in') || this.is('=')) break; items.push(this.postfixTarget()); } return items.length > 1 ? N('Tuple', { items }, items[0].line) : items[0]; }
    postfixTarget() { if (this.is('(') || this.is('[')) { const open = this.next().v, close = open === '(' ? ')' : ']'; const items = []; while (!this.is(close)) { items.push(this.postfixTarget()); if (!this.accept(',')) break; } this.expect(close); return N('Tuple', { items }, this.cur.line); } return this.postfix(); }
    primary() {
      const t = this.cur, w = this.word(t);
      if (t.t === 'num') { this.next(); return N('Num', { v: t.v }, t.line); }
      if (t.t === 'str') { this.next(); let v = t.v; while (this.cur.t === 'str') v += this.next().v; return N('Str', { v }, t.line); }
      if (t.t === 'id') {
        if (['true', 'True', 'TRUE'].includes(t.v)) { this.next(); return N('Bool', { v: true }, t.line); }
        if (['false', 'False', 'FALSE'].includes(t.v)) { this.next(); return N('Bool', { v: false }, t.line); }
        if (['null', 'None', 'nil', 'NIL', 'nullptr', 'undefined', 'NULL', 'Nil'].includes(t.v)) { this.next(); return N('Null', {}, t.line); }
        if (this.lang === 'c' && t.v === 'new') { this.next(); let ty = this.next().v; while (this.is('.') || this.is('::')) { this.next(); ty += '.' + this.next().v; } if (this.is('<')) this.skipGeneric(); if (this.is('[')) { this.next(); const size = this.is(']') ? null : this.expr(); this.expect(']'); while (this.accept('[')) { if (!this.is(']')) this.expr(); this.expect(']'); } let init = null; if (this.is('{')) init = this.primary(); return N('NewArr', { ty, size, init }, t.line); } const args = this.is('(') ? (this.next(), this.args(')')) : []; if (this.is('{')) this.skipBraces(); return N('New', { ty, args }, t.line); }
        if (this.lang === 'py' && t.v === 'lambda') { this.next(); const params = []; while (!this.is(':')) { const p = this.next(); if (p.t === 'id') params.push(p.v); } this.next(); this.noTern = false; const body = this.expr(); return N('Lam', { params, body }, t.line); }
        if (this.lang === 'c' && this.is('=>', 1)) { this.next(); this.next(); return N('Lam', { params: [t.v], body: this.lamBody() }, t.line); }
        if (this.lang === 'c' && t.v === 'if' && this.is('(', 1)) { this.next(); this.next(); const c = this.expr(); this.expect(')'); const a = this.is('{') ? this.blockExpr() : this.expr(); this.expect('else'); const b = this.is('{') ? this.blockExpr() : this.expr(); return N('Tern', { c, a, b }, t.line); }
        if (this.lang === 'c' && t.v === 'function' && this.is('(', 1)) { this.next(); const params = this.paramList(); const body = this.blockC(); return N('Lam', { params, body }, t.line); }
        if (this.lang === 'pseudo' && ['length', 'len'].includes(w) && this.is('of', 1)) { this.next(); this.next(); return N('Call', { f: N('Name', { id: 'length' }, t.line), args: [this.postfix()] }, t.line); }
        this.next(); return N('Name', { id: t.v }, t.line);
      }
      if (this.is('(')) {
        if (this.lang === 'c') { let d = 0, j = this.p; for (; j < this.k.length; j++) { const v = this.k[j].v; if (v === '(') d++; else if (v === ')') { d--; if (!d) break; } } if (this.k[j + 1] && this.k[j + 1].v === '=>') { const params = this.paramList(); this.next(); return N('Lam', { params, body: this.lamBody() }, t.line); } }
        this.next(); this.skipNlIn(); if (this.is(')')) { this.next(); return N('Tuple', { items: [] }, t.line); }
        const save = this.noTern; this.noTern = false; let e = this.expr(); if (this.lang === 'py' && this.is('for')) e = this.comp(e);
        if (this.is(',')) { const items = [e]; while (this.accept(',')) { this.skipNlIn(); if (this.is(')')) break; items.push(this.expr()); } e = N('Tuple', { items }, t.line); }
        this.noTern = save; this.skipNlIn(); this.expect(')'); return e.T === 'Tuple' ? e : Object.assign(e, { paren: true });
      }
      if (this.is('[')) { this.next(); this.skipNlIn(); const items = []; while (!this.is(']')) { let e = this.expr(); if (this.lang === 'py' && this.is('for')) { e = this.comp(e); this.skipNlIn(); this.expect(']'); return N('List', { items: [e], comp: true }, t.line); } items.push(e); this.skipNlIn(); if (!this.accept(',')) break; this.skipNlIn(); } this.expect(']'); return N('List', { items }, t.line); }
      if (this.is('{')) { this.next(); this.skipNlIn(); const items = [], pairs = []; while (!this.is('}')) { if (this.is('...') || this.is('**')) this.next(); const k = this.expr(); if (this.accept(':')) { pairs.push([k, this.expr()]); } else items.push(k); this.skipNlIn(); if (!this.accept(',')) break; this.skipNlIn(); } this.expect('}'); return pairs.length ? N('Dict', { items: pairs }, t.line) : N('List', { items, brace: true }, t.line); }
      this.fail(`unexpected ${this.desc(t)} in an expression`);
    }
    blockExpr() { this.expect('{'); this.skipNlIn(); const e = this.expr(); this.accept(';'); this.skipNlIn(); this.expect('}'); return e; }
    lamBody() { if (this.is('{')) return this.blockC(); return this.expr(); }
    skipBraces() { let d = 0; do { const t = this.next(); if (t.v === '{') d++; else if (t.v === '}') d--; } while (d > 0 && !this.eof()); }

    /** Parameter list "(…)": names only, for any of the supported syntaxes. */
    paramList(goStyle) {
      this.expect('('); const groups = [[]]; let d = 0;
      while (!this.eof()) { const t = this.cur; if (d === 0 && t.v === ')') break; if ('([{<'.includes(t.v) && t.t === 'op') d++; if (')]}>'.includes(t.v) && t.t === 'op') d--; if (d === 0 && t.v === ',' && t.t === 'op') groups.push([]); else if (!['nl', 'indent', 'dedent'].includes(t.t)) groups[groups.length - 1].push(t); this.next(); }
      this.expect(')');
      return groups.map(g => { const eq = g.findIndex(t => t.v === '=' && t.t === 'op'); if (eq >= 0) g = g.slice(0, eq); const col = g.findIndex(t => t.v === ':' && t.t === 'op'); if (col >= 0) g = g.slice(0, col); const ids = g.filter(t => t.t === 'id' && !MODS.has(t.v) && t.v !== 'const' && t.v !== 'final' && !(t.v === 'void' && g.length === 1)); if (!ids.length) return null; return (goStyle ? ids[0] : ids[ids.length - 1]).v; }).filter(Boolean);
    }

    /* ----- shared statement helpers ----- */
    fnNode(name, params, body, l, cls) { return N('Fn', { name: cls ? `${cls}.${name}` : name, short: name, params, body, cls: cls || null }, l); }
    mkAssign(target, op, value, l) {
      const o = op === '←' || op === '<-' || op === ':=' ? '=' : op;
      return N('Assign', { op: o, t: target, v: value }, l);
    }
    assignable(e) { return e && ['Name', 'Idx', 'Mem', 'Tuple', 'List'].includes(e.T); }
    /** After parsing an expression at statement level, turn assignment forms into Assign. */
    finishSimple(e, l) {
      const t = this.cur;
      if ((t.t === 'op') && ASSIGN_OPS.has(t.v) && this.assignable(e)) {
        this.next();
        if (t.v === ':=' && this.lang === 'c') return this.declOrAssign(e, this.exprListC(), l, true);
        let v = this.lang === 'py' ? this.exprList() : this.expr();
        if (this.lang !== 'c' || true) while (this.cur.t === 'op' && this.cur.v === '=' && this.assignable(v)) { this.next(); const v2 = this.lang === 'py' ? this.exprList() : this.expr(); return N('Block', { body: [this.mkAssign(v, '=', v2, l), this.mkAssign(e, '=', v, l)], chain: true }, l); }
        return this.mkAssign(e, t.v, v, l);
      }
      if (this.lang === 'pseudo' && e.T === 'Bin' && e.op === '==' && this.assignable(e.l) && !e.paren) return this.mkAssign(e.l, '=', e.r, l);
      if (e.T === 'Upd') return this.mkAssign(e.e, e.op === '++' ? '+=' : '-=', N('Num', { v: '1' }, l), l);
      if (this.lang === 'c' && e.T === 'Asg') return this.mkAssign(e.t, e.op, e.v, l);
      if (e.T === 'Tuple') { const k = e.items.findIndex(x => x.T === 'Asg'); if (k > 0 && e.items.slice(0, k).every(x => this.assignable(x)) && e.items.slice(k + 1).every(x => x.T !== 'Asg')) { const ts = e.items.slice(0, k).concat([e.items[k].t]), vs = [e.items[k].v].concat(e.items.slice(k + 1)); return this.mkAssign(N('Tuple', { items: ts }, l), e.items[k].op, N('Tuple', { items: vs }, l), l); } }
      if (e.T === 'Tuple' && e.items.length && e.items.every(x => x.T === 'Asg' || x.T === 'Upd')) return N('Block', { body: e.items.map(x => x.T === 'Asg' ? this.mkAssign(x.t, x.op, x.v, l) : this.mkAssign(x.e, x.op === '++' ? '+=' : '-=', N('Num', { v: '1' }, l), l)), chain: true }, l);
      return N('Expr', { e }, l);
    }
    exprListC() { const e = this.expr(); if (!this.is(',')) return e; const items = [e]; while (this.accept(',')) items.push(this.expr()); return N('Tuple', { items }, e.line); }
    declOrAssign(t, v, l) { if (t.T === 'Name') return N('Var', { name: t.id, init: v, vtype: null }, l); if (t.T === 'Tuple' && v.T === 'Tuple' && t.items.every(x => x.T === 'Name')) return N('Block', { body: t.items.map((x, k) => N('Var', { name: x.id, init: v.items[k] || null, vtype: null }, l)) }, l); return this.mkAssign(t, '=', v, l); }

    /* ----- C family ----- */
    programC() {
      const body = [];
      while (!this.eof()) { const l = this.cur.line, p0 = this.p; try { const s = this.topC(); if (s) body.push(s); } catch (e) { body.push(this.recover(e, l)); } if (this.p === p0) this.next(); }
      return body;
    }
    skipLine() { const l = this.cur.line; while (!this.eof() && this.cur.line === l && !this.is(';')) this.next(); this.accept(';'); }
    topC(cls) {
      while (this.accept(';'));
      if (this.eof()) return null;
      if (this.isAny(new Set(['import', 'package', 'using', 'namespace', 'typedef', 'module', 'extern', 'require', 'use'])) && !this.is('(', 1)) { if (this.is('namespace') && this.peek(2).v === '{') { this.next(); this.next(); this.next(); return null; } this.skipLine(); return null; }
      if (this.is('}') && cls === undefined) { this.next(); return null; }
      let j = this.p; while (this.k[j].t === 'id' && MODS.has(this.k[j].v)) j++;
      if (this.k[j].t === 'id' && ['class', 'struct', 'interface', 'enum', 'record', 'object', 'impl', 'trait'].includes(this.k[j].v) && this.k[j + 1].t === 'id') { this.p = j; return this.classC(); }
      if (this.k[j].t === 'op' && this.k[j].v === '@') { this.next(); this.next(); if (this.is('(')) { this.next(); this.args(')'); } return null; }
      if (this.isFnStart(cls)) return this.functionC(cls);
      return this.stmtC();
    }
    isFnStart(cls) {
      let j = this.p; const K = this.k;
      while (K[j].t === 'id' && MODS.has(K[j].v)) j++;
      if (K[j].t === 'id' && FNKW.has(K[j].v) && K[j].v !== 'def') return K[j + 1].t === 'id' || K[j + 1].v === '(';
      if (K[j].t !== 'id' || CTRL.has(K[j].v)) return false;
      let lastId = -1, guard = 0;
      while (guard++ < 40) {
        const t = K[j];
        if (t.t === 'id') { if (CTRL.has(t.v)) return false; lastId = j; j++; }
        else if (t.t === 'op' && ['::', '.', '*', '&', '[', ']', '?', '~'].includes(t.v)) j++;
        else if (t.t === 'op' && t.v === '<') { let d = 0; do { if (K[j].v === '<') d++; else if (K[j].v === '>') d--; else if (K[j].v === '>>') d -= 2; j++; } while (d > 0 && K[j].t !== 'eof'); }
        else break;
      }
      if (K[j].v !== '(' || lastId < 0) return false;
      const idsBefore = K.slice(this.p, j).filter(t => t.t === 'id' && !MODS.has(t.v)).length;
      if (idsBefore < 2 && !cls && !(K[lastId].v === 'main')) { let d = 0, q = j; for (; q < K.length; q++) { if (K[q].v === '(') d++; else if (K[q].v === ')') { d--; if (!d) break; } } if (!(K[q + 1] && K[q + 1].v === '{')) return false; }
      let d = 0, q = j; for (; q < K.length; q++) { if (K[q].v === '(') d++; else if (K[q].v === ')') { d--; if (!d) break; } if (K[q].t === 'eof') return false; }
      q++; let guard2 = 0; while (K[q] && guard2++ < 30) { if (K[q].v === '{') return true; if (K[q].v === ';' || K[q].v === '=' || K[q].v === '}' || K[q].t === 'eof') return K[q].v === ';' && !!cls && false; q++; }
      return false;
    }
    functionC(cls) {
      const l = this.cur.line; while (this.cur.t === 'id' && MODS.has(this.cur.v)) this.next();
      let name, go = false;
      if (this.cur.t === 'id' && FNKW.has(this.cur.v)) { go = this.cur.v === 'func'; this.next(); if (this.is('(')) { this.paramList(true); } name = this.next().v; if (this.is('<')) this.skipGeneric(); }
      else { let lastId = null; while (!this.is('(')) { const t = this.next(); if (t.t === 'id') lastId = t.v; if (t.v === '<') { this.p--; this.skipGeneric(); } if (this.eof()) this.fail('unterminated function header'); } name = lastId; if (name === 'operator') name = 'operator'; }
      const params = this.paramList(go);
      while (!this.is('{') && !this.eof()) this.next();
      const body = this.blockC();
      return this.fnNode(name, params, body, l, cls);
    }
    classC() {
      const l = this.cur.line; const kind = this.next().v; const name = this.next().v; while (!this.is('{') && !this.eof()) this.next(); this.expect('{');
      const members = [], fields = [];
      if (kind === 'enum') { while (!this.is('}') && !this.eof()) this.next(); this.expect('}'); this.accept(';'); return N('Class', { name, members, fields, kind }, l); }
      while (!this.is('}') && !this.eof()) {
        const l2 = this.cur.line, p0 = this.p;
        try {
          if ((this.is('public') || this.is('private') || this.is('protected')) && this.is(':', 1)) { this.next(); this.next(); continue; }
          if (this.accept(';')) continue;
          const m = this.topC(name);
          if (m) { if (m.T === 'Fn') members.push(m); else if (m.T === 'Class') members.push(m); else fields.push(m); }
        } catch (e) { fields.push(this.recover(e, l2)); }
        if (this.p === p0) this.next();
      }
      this.expect('}'); this.accept(';');
      return N('Class', { name, members, fields, kind }, l);
    }
    blockC() { this.expect('{'); const body = []; while (!this.is('}') && !this.eof()) { const l = this.cur.line, p0 = this.p; try { const s = this.stmtC(); if (s) body.push(s); } catch (e) { body.push(this.recover(e, l)); } if (this.p === p0) this.next(); } this.expect('}'); return body; }
    bodyC() { const s = this.stmtC(); return s == null ? [] : s.T === 'Block' && !s.chain ? s.body : [s]; }
    condC() { if (this.is('(')) { const l = this.cur.line; this.next(); const e = this.expr(); this.expect(')'); if (this.is('&&') || this.is('||')) { const op = this.next().v; return N('Bin', { op: canon(op), l: e, r: this.expr() }, l); } return e; } const save = this.noBrace; const e = this.expr(); return e; }
    isDeclStart() {
      const K = this.k, p = this.p, t0 = K[p];
      if (t0.t !== 'id') return false;
      if (['let', 'const', 'var', 'val', 'auto', 'final', 'static', 'register', 'unsigned', 'signed', 'long', 'short'].includes(t0.v)) return !(K[p + 1].v === '(' || K[p + 1].v === '.');
      if (CTRL.has(t0.v) || ['return', 'break', 'continue', 'throw', 'print', 'echo'].includes(t0.v)) return false;
      if (TYPEKW.has(t0.v) && !['.', '(', '=', '::'].includes(K[p + 1].v)) return true;
      let j = p + 1;
      while (K[j].v === '.' || K[j].v === '::') j += 2;
      if (K[j].v === '<') { let d = 0, q = j; for (; q < j + 40; q++) { const v = K[q].v; if (v === '<') d++; else if (v === '>') { d--; if (!d) break; } else if (v === '>>') { d -= 2; if (d <= 0) break; } else if (!(K[q].t === 'id' || [',', '.', '[', ']', '?', '::', '*'].includes(v))) return false; } j = q + 1; }
      while (K[j].v === '[' && K[j + 1].v === ']') j += 2;
      while (K[j].v === '*' || K[j].v === '&' || K[j].v === '?') j++;
      return K[j].t === 'id' && !CTRL.has(K[j].v) && [';', '=', ',', '[', '(', ':', '{'].includes(K[j + 1].v) && !(K[j + 1].v === '(' && K[j].line !== K[p].line);
    }
    declC() {
      const l = this.cur.line; let vtype = '';
      const kw0 = this.cur.v; const typeless = ['let', 'const', 'var', 'val', 'auto'].includes(kw0);
      while (this.cur.t === 'id' && (MODS.has(this.cur.v) || ['let', 'const', 'var', 'val', 'final', 'auto', 'register'].includes(this.cur.v))) { if (!typeless || this.cur.v !== kw0) vtype += this.cur.v + ' '; this.next(); if (!typeless) continue; break; }
      if (this.is('[') || this.is('{')) { const target = this.postfixTarget2(); this.expect('='); const v = this.expr(); this.accept(';'); return this.mkAssign(target, '=', v, l); }
      if (!typeless || !(this.peek(1).v === '=' || this.peek(1).v === ':' || this.peek(1).v === ';' || this.peek(1).v === ',')) {
        while (this.cur.t === 'id' && ['unsigned', 'signed', 'long', 'short', 'const'].includes(this.cur.v) && this.peek(1).t === 'id') vtype += this.next().v + ' ';
        vtype += this.next().v; while (this.is('.') || this.is('::')) { this.next(); vtype += '.' + this.next().v; }
        if (this.is('<')) { const s = this.p; this.skipGeneric(); vtype += this.k.slice(s, this.p).map(t => t.v).join(''); }
        while (this.is('[') && this.is(']', 1)) { this.next(); this.next(); vtype += '[]'; }
      }
      const decls = [];
      do {
        while (this.is('*') || this.is('&') || this.is('?')) { vtype += this.next().v; }
        const name = this.next(); if (name.t !== 'id') this.fail(`expected a variable name, found ${this.desc(name)}`, name);
        let arr = '';
        while (this.accept('[')) { arr += '[' + (this.is(']') ? '' : this.exprStr(this.expr())) + ']'; this.expect(']'); }
        if (this.accept(':')) { while (!this.is('=') && !this.is(';') && !this.is(',') && !this.eof() && this.cur.line === name.line) this.next(); }
        let init = null;
        if (this.accept('=')) init = this.expr();
        else if (this.is('(') && !typeless) { this.next(); init = N('New', { ty: vtype, args: this.args(')') }, l); }
        else if (this.is('{')) init = this.primary();
        decls.push(N('Var', { name: name.v, init, vtype: (vtype + arr).trim() || null }, l));
      } while (this.accept(','));
      this.accept(';');
      return decls.length === 1 ? decls[0] : N('Block', { body: decls }, l);
    }
    postfixTarget2() { const open = this.next().v, close = open === '[' ? ']' : '}'; const items = []; while (!this.is(close) && !this.eof()) { const t = this.next(); if (t.t === 'id') items.push(N('Name', { id: t.v }, t.line)); } this.expect(close); return N('Tuple', { items }, this.cur.line); }
    exprStr(e) { return VCS.codelab ? VCS.codelab.exprStr(e, 'c') : '…'; }
    stmtC() {
      const t = this.cur, l = t.line, w = this.word(t);
      if (this.is('{')) { return N('Block', { body: this.blockC() }, l); }
      if (this.accept(';')) return null;
      if (t.t === 'id' && this.is(':', 1) && !['default', 'case'].includes(w) && (this.peek(2).v === 'for' || this.peek(2).v === 'while' || this.peek(2).v === 'do')) { this.next(); this.next(); return this.stmtC(); }
      if (t.t === 'id') switch (w) {
        case 'if': { this.next(); const c = this.condC(); const then = this.bodyC(); let els = null; if (this.accept('else')) els = this.bodyC(); return N('If', { c, then, els }, l); }
        case 'while': { this.next(); const c = this.condC(); const body = this.is(';') ? (this.next(), []) : this.bodyC(); return N('While', { c, body }, l); }
        case 'do': { this.next(); const body = this.bodyC(); this.expect('while'); const c = this.condC(); this.accept(';'); return N('DoWhile', { body, c }, l); }
        case 'loop': { if (this.is('{', 1)) { this.next(); return N('While', { c: N('Bool', { v: true }, l), body: this.blockC() }, l); } break; }
        case 'for': case 'foreach': return this.forC();
        case 'switch': case 'match': case 'when': { this.next(); const d = this.condC(); this.expect('{'); const cases = []; while (!this.is('}') && !this.eof()) { let test = null; if (this.accept('case')) { test = this.expr(); while (this.accept(',')) this.expr(); if (!this.accept(':')) this.accept('->'); } else if (this.accept('default')) { if (!this.accept(':')) this.accept('->'); } else if (this.is('_') || this.is('else')) { this.next(); this.accept('=>'); this.accept('->'); } else { test = this.expr(); if (!this.accept('=>')) this.accept('->'); } const body = []; while (!this.is('case') && !this.is('default') && !this.is('}') && !this.eof()) { const s = this.stmtC(); if (s) body.push(s); if (w !== 'switch') break; } cases.push({ test, body }); this.accept(','); } this.expect('}'); return N('Switch', { d, cases, arrow: w !== 'switch' }, l); }
        case 'return': { this.next(); const e = this.is(';') || this.is('}') || this.cur.line !== l ? null : this.exprListC(); this.accept(';'); return N('Return', { e }, l); }
        case 'break': this.next(); if (this.cur.t === 'id' && this.cur.line === l) this.next(); this.accept(';'); return N('Break', {}, l);
        case 'continue': this.next(); if (this.cur.t === 'id' && this.cur.line === l) this.next(); this.accept(';'); return N('Continue', {}, l);
        case 'throw': case 'panic': { this.next(); const e = this.expr(); this.accept(';'); return N('Throw', { e }, l); }
        case 'try': { this.next(); if (this.is('(')) { this.next(); this.args(')'); } const body = this.blockC(); const handlers = []; let fin = null; while (this.is('catch') || this.is('except')) { this.next(); let name = null; if (this.is('(')) { const ps = this.paramList(); name = ps[ps.length - 1] || null; } handlers.push({ name, body: this.blockC() }); } if (this.accept('finally')) fin = this.blockC(); return N('Try', { body, handlers, fin }, l); }
        case 'class': case 'struct': case 'interface': case 'enum': return this.classC();
        case 'else': this.fail("'else' without a matching 'if'");
        case 'case': case 'default': this.fail(`'${w}' outside a switch`);
        case 'defer': case 'go': { this.next(); return N('Expr', { e: this.expr() }, l); }
      }
      if (this.isFnStart()) return this.functionC();
      if (this.isDeclStart()) return this.declC();
      const e = this.exprListC();
      if (this.is(':=')) { this.next(); const v = this.exprListC(); this.accept(';'); return this.declOrAssign(e, v, l); }
      const s = this.finishSimple(e, l); this.accept(';'); return s;
    }
    forC() {
      const l = this.cur.line; this.next(); if (this.is('await')) this.next();
      const paren = this.is('(');
      const K = this.k; let j = this.p + (paren ? 1 : 0), d = paren ? 1 : 0, semi = -1, sep = -1, sepKind = null, end = -1;
      for (; j < K.length; j++) { const v = K[j].v; if (K[j].t === 'op' && '([{'.includes(v)) { if (!paren && v === '{' && d === 0) { end = j; break; } d++; } else if (K[j].t === 'op' && ')]}'.includes(v)) { d--; if (paren && d === 0) { end = j; break; } } else if (d === (paren ? 1 : 0)) { if (v === ';' && K[j].t === 'op' && semi < 0) semi = j; if (sep < 0 && ((v === ':' && K[j].t === 'op') || (K[j].t === 'id' && (v === 'of' || v === 'in' || v === 'range')))) { sep = j; sepKind = v; } } if (K[j].t === 'eof') break; }
      if (paren) this.next();
      if (semi >= 0) {
        const init = []; if (!this.is(';')) { const s = this.isDeclStart() ? this.declC() : (() => { const e = this.exprListC(); if (this.is(':=')) { this.next(); return this.declOrAssign(e, this.exprListC(), l); } return this.finishSimple(e, l); })(); if (s) init.push(...(s.T === 'Block' ? s.body : [s])); }
        this.accept(';'); const c = this.is(';') ? N('Bool', { v: true }, l) : this.expr(); this.expect(';');
        const upd = []; while (!(paren ? this.is(')') : this.is('{'))) { const e = this.expr(); upd.push(this.is('=') || this.cur.t === 'op' && ASSIGN_OPS.has(this.cur.v) ? this.finishSimple(e, l) : this.finishSimple(e, l)); if (!this.accept(',')) break; }
        if (paren) this.expect(')');
        return N('For', { init, c, upd, body: this.bodyC() }, l);
      }
      if (sep >= 0) {
        let name = null; const ids = K.slice(this.p, sep).filter(t => t.t === 'id' && !['let', 'const', 'var', 'auto', 'final', 'val', 'mut'].includes(t.v) && !TYPEKW.has(t.v));
        name = ids.length ? ids[ids.length - 1].v : '_';
        let target = N('Name', { id: name }, l);
        if (sepKind === 'range' || (ids.length > 1 && K.slice(this.p, sep).some(t => t.v === ','))) target = ids.length > 1 ? N('Tuple', { items: ids.map(t => N('Name', { id: t.v }, l)) }, l) : target;
        this.p = sep + 1; const it = this.expr(); if (paren) this.expect(')');
        if (sepKind === 'range' && target.T === 'Tuple') target = target.items[target.items.length - 1];
        if (it.T === 'Range') return N('ForRange', { v: name, a: it.a, b: it.b, step: null, incl: false, down: false, body: this.bodyC() }, l);
        return N('ForEach', { v: target, it, body: this.bodyC() }, l);
      }
      if (!paren && this.is('{')) return N('While', { c: N('Bool', { v: true }, l), body: this.bodyC() }, l);
      const c = this.expr(); if (paren) this.expect(')'); return N('While', { c, body: this.bodyC() }, l);
    }

    /* ----- Python ----- */
    programPy() { const body = []; while (!this.eof()) { this.skipNl(); if (this.eof()) break; if (this.cur.t === 'dedent' || this.cur.t === 'indent') { this.next(); continue; } const l = this.cur.line, p0 = this.p; try { body.push(...this.stmtPy()); } catch (e) { body.push(this.recover(e, l)); } if (this.p === p0) this.next(); } return body; }
    blockPy() {
      this.expect(':');
      if (this.cur.t !== 'nl') { const s = this.simplePy(); return s; }
      this.next(); while (this.cur.t === 'nl') this.next(); if (this.cur.t !== 'indent') this.fail('expected an indented block');
      this.next(); const body = [];
      while (this.cur.t !== 'dedent' && !this.eof()) { if (this.cur.t === 'nl') { this.next(); continue; } const l = this.cur.line, p0 = this.p; try { body.push(...this.stmtPy()); } catch (e) { body.push(this.recover(e, l)); } if (this.p === p0) this.next(); }
      if (this.cur.t === 'dedent') this.next();
      return body;
    }
    stmtPy(cls) {
      const t = this.cur, l = t.line, w = this.word(t);
      if (t.t === 'op' && t.v === '@') { this.next(); this.expr(); if (this.cur.t === 'nl') this.next(); return []; }
      if (t.t === 'id') switch (w) {
        case 'async': this.next(); return this.stmtPy(cls);
        case 'def': { this.next(); const name = this.next().v; const params = this.paramList().map(p => p.replace(/^\*+/, '')); if (this.accept('->')) while (!this.is(':') && !this.eof()) this.next(); const body = this.blockPy(); return [this.fnNode(name, params, body, l, cls)]; }
        case 'class': { this.next(); const name = this.next().v; if (this.is('(')) { this.next(); this.args(')'); } const inner = this.blockPyIn(name); return [N('Class', { name, members: inner.filter(s => s.T === 'Fn' || s.T === 'Class'), fields: inner.filter(s => s.T !== 'Fn' && s.T !== 'Class'), kind: 'class' }, l)]; }
        case 'if': { this.next(); const c = this.expr(); const then = this.blockPy(); return [N('If', { c, then, els: this.elsePy() }, l)]; }
        case 'while': { this.next(); const c = this.expr(); const body = this.blockPy(); let orelse = null; if (this.is('else')) { this.next(); orelse = this.blockPy(); } return [N('While', { c, body, orelse }, l)]; }
        case 'for': { this.next(); const v = this.targetList(); this.expect('in'); const it = this.exprList(); const body = this.blockPy(); let orelse = null; if (this.is('else')) { this.next(); orelse = this.blockPy(); } if (v.T === 'Name' && it.T === 'Call' && it.f.T === 'Name' && it.f.id === 'range' && it.args.length >= 1 && it.args.length <= 3) { const A = it.args, a = A.length > 1 ? A[0] : N('Num', { v: '0' }, l), b = A.length > 1 ? A[1] : A[0], step = A[2] || null; const down = !!(step && step.T === 'Num' && +step.v < 0); return [N('ForRange', { v: v.id, a, b, step, incl: false, down, body, orelse }, l)]; } return [N('ForEach', { v, it, body, orelse }, l)]; }
        case 'try': { this.next(); const body = this.blockPy(); const handlers = []; let fin = null, orelse = null; while (this.is('except')) { this.next(); let name = null; if (!this.is(':')) { this.expr(); if (this.accept('as')) name = this.next().v; } handlers.push({ name, body: this.blockPy() }); } if (this.is('else')) { this.next(); orelse = this.blockPy(); } if (this.is('finally')) { this.next(); fin = this.blockPy(); } return [N('Try', { body: orelse ? body.concat(orelse) : body, handlers, fin }, l)]; }
        case 'with': { this.next(); const pre = []; do { const e = this.expr(); if (this.accept('as')) { const n = this.next(); pre.push(N('Var', { name: n.v, init: e, vtype: null }, l)); } else pre.push(N('Expr', { e }, l)); } while (this.accept(',')); const body = this.blockPy(); return pre.concat(body); }
        case 'match': if (this.peek(1).t !== 'op' || this.peek(1).v === '(') { const save = this.p; try { this.next(); const d = this.expr(); this.expect(':'); this.expect('nl'); this.expect('indent'); const cases = []; while (this.is('case')) { this.next(); const pat = this.expr(); const body = this.blockPy(); cases.push({ test: pat.T === 'Name' && pat.id === '_' ? null : pat, body }); while (this.cur.t === 'nl') this.next(); } if (this.cur.t === 'dedent') this.next(); return [N('Switch', { d, cases, arrow: true }, l)]; } catch (e) { this.p = save; } } break;
      }
      return this.simplePy();
    }
    blockPyIn(cls) { this.expect(':'); if (this.cur.t !== 'nl') return this.simplePy(); this.next(); while (this.cur.t === 'nl') this.next(); if (this.cur.t !== 'indent') this.fail('expected an indented block'); this.next(); const body = []; while (this.cur.t !== 'dedent' && !this.eof()) { if (this.cur.t === 'nl') { this.next(); continue; } const l = this.cur.line, p0 = this.p; try { body.push(...this.stmtPy(cls)); } catch (e) { body.push(this.recover(e, l)); } if (this.p === p0) this.next(); } if (this.cur.t === 'dedent') this.next(); return body; }
    elsePy() { if (this.is('elif')) { const l = this.cur.line; this.next(); const c = this.expr(); const then = this.blockPy(); return [N('If', { c, then, els: this.elsePy(), elif: true }, l)]; } if (this.is('else')) { this.next(); return this.blockPy(); } return null; }
    simplePy() {
      const out = [];
      do {
        if (this.cur.t === 'nl' || this.eof()) break;
        const t = this.cur, l = t.line, w = this.word(t);
        if (t.t === 'id' && w === 'return') { this.next(); out.push(N('Return', { e: this.cur.t === 'nl' || this.is(';') || this.eof() ? null : this.exprList() }, l)); continue; }
        if (t.t === 'id' && w === 'pass') { this.next(); out.push(N('Pass', {}, l)); continue; }
        if (t.t === 'id' && w === 'break') { this.next(); out.push(N('Break', {}, l)); continue; }
        if (t.t === 'id' && w === 'continue') { this.next(); out.push(N('Continue', {}, l)); continue; }
        if (t.t === 'id' && w === 'raise') { this.next(); out.push(N('Throw', { e: this.cur.t === 'nl' ? null : this.expr() }, l)); while (this.accept('from')) this.expr(); continue; }
        if (t.t === 'id' && ['import', 'from', 'global', 'nonlocal'].includes(w)) { while (this.cur.t !== 'nl' && !this.eof() && !this.is(';')) this.next(); continue; }
        if (t.t === 'id' && w === 'del') { this.next(); out.push(N('Expr', { e: N('Call', { f: N('Name', { id: 'del' }, l), args: [this.exprList()] }, l) }, l)); continue; }
        if (t.t === 'id' && w === 'assert') { this.next(); const a = [this.expr()]; if (this.accept(',')) a.push(this.expr()); out.push(N('Expr', { e: N('Call', { f: N('Name', { id: 'assert' }, l), args: a }, l) }, l)); continue; }
        if (t.t === 'id' && w === 'print' && this.peek(1).t !== 'op') { this.next(); out.push(N('Expr', { e: N('Call', { f: N('Name', { id: 'print' }, l), args: [this.exprList()] }, l) }, l)); continue; }
        const e = this.exprList();
        if (this.is(':') && e.T === 'Name') { this.next(); while (!this.is('=') && this.cur.t !== 'nl' && !this.eof()) this.next(); if (this.accept('=')) { out.push(N('Var', { name: e.id, init: this.exprList(), vtype: null }, l)); } else out.push(N('Var', { name: e.id, init: null, vtype: null }, l)); continue; }
        const s = this.finishSimple(e, l);
        if (!(s.T === 'Expr' && s.e.T === 'Str')) out.push(...(s.T === 'Block' && s.chain ? s.body : [s]));
      } while (this.accept(';'));
      if (this.cur.t === 'nl') this.next(); else if (!['eof', 'dedent'].includes(this.cur.t)) this.fail(`unexpected ${this.desc(this.cur)}`);
      return out;
    }

    /* ----- pseudocode ----- */
    programPs() { const body = []; while (!this.eof()) { this.skipNl(); if (this.eof()) break; if (this.cur.t === 'dedent' || this.cur.t === 'indent') { this.next(); continue; } const l = this.cur.line, p0 = this.p; try { const s = this.isProcStart() ? this.procPs() : this.stmtPs(); if (s) body.push(...[].concat(s)); } catch (e) { body.push(this.recover(e, l)); } if (this.p === p0) this.next(); } return body; }
    isProcStart() {
      if (this.isAny(new Set(['algorithm', 'function', 'procedure', 'proc', 'func', 'subroutine', 'sub', 'method', 'def'])) && this.peek(1).t === 'id') return true;
      if (this.cur.t === 'id' && this.is('(', 1)) { let d = 0, j = this.p + 1; for (; j < this.k.length; j++) { if (this.k[j].v === '(') d++; else if (this.k[j].v === ')') { d--; if (!d) break; } } const a = this.k[j + 1], b = this.k[j + 2]; return a && a.t === 'nl' && b && b.t === 'indent'; }
      return false;
    }
    procPs() {
      const l = this.cur.line; if (this.isAny(new Set(['algorithm', 'function', 'procedure', 'proc', 'func', 'subroutine', 'sub', 'method', 'def']))) this.next();
      const name = this.next().v; const params = this.is('(') ? this.paramList() : [];
      while (this.cur.t !== 'nl' && !this.eof() && !this.is(':')) this.next(); this.accept(':');
      if (this.cur.t === 'nl') this.next();
      this.skipNl(); if (this.is('begin')) { this.next(); if (this.cur.t === 'nl') this.next(); }
      const body = this.blockPs();
      this.endPs(['function', 'procedure', 'algorithm', 'proc', 'sub', name.toLowerCase().replace(/-/g, '')]);
      return this.fnNode(name, params, body, l);
    }
    endPs(words) {
      if (this.isAny(new Set(['endfunction', 'endprocedure', 'endalgorithm', 'endif', 'endwhile', 'endfor', 'endloop', 'endcase', 'endtry']))) { this.next(); this.restOfLine(); return true; }
      if (this.is('end')) { this.next(); if (this.cur.t === 'id' && (words.includes(this.word(this.cur)) || true) && this.cur.t !== 'nl') this.next(); this.restOfLine(); return true; }
      if (this.is('next') && words.includes('for')) { this.next(); if (this.cur.t === 'id') this.next(); this.restOfLine(); return true; }
      return false;
    }
    restOfLine() { while (this.cur.t !== 'nl' && !this.eof() && this.cur.t !== 'dedent' && this.cur.t !== 'indent') this.next(); if (this.cur.t === 'nl') this.next(); }
    blockPs() {
      while (this.cur.t === 'nl') this.next();
      const body = []; const indented = this.cur.t === 'indent'; if (indented) this.next();
      while (!this.eof()) {
        if (this.cur.t === 'nl') { this.next(); continue; }
        if (this.cur.t === 'dedent') { if (indented) { this.next(); break; } this.next(); continue; }
        if (this.cur.t === 'indent') { this.next(); body.push(...this.blockPsInner()); continue; }
        if (this.isAny(PS_END) || this.caseEnd()) break;
        if (this.is('begin')) { this.next(); continue; }
        const l = this.cur.line, p0 = this.p; try { const s = this.stmtPs(); if (s) body.push(...[].concat(s)); } catch (e) { body.push(this.recover(e, l)); } if (this.p === p0) this.next();
      }
      return body;
    }
    caseEnd() { return this.inCase > 0 && (this.is('otherwise') || this.is('default') || (this.is('case') && !this.is('of', 2))); }
    blockPsInner() { const body = []; while (!this.eof() && this.cur.t !== 'dedent') { if (this.cur.t === 'nl') { this.next(); continue; } if (this.isAny(PS_END) || this.caseEnd()) break; const l = this.cur.line, p0 = this.p; try { const s = this.stmtPs(); if (s) body.push(...[].concat(s)); } catch (e) { body.push(this.recover(e, l)); } if (this.p === p0) this.next(); } if (this.cur.t === 'dedent') this.next(); return body; }
    lineBlockPs() { if (this.cur.t === 'nl' || this.cur.t === 'indent') return this.blockPs(); const s = this.stmtPs(true); return s ? [].concat(s) : []; }
    stmtPs(single) {
      const t = this.cur, l = t.line, w = this.word(t);
      const done = s => { if (!single) this.endStmt(); return s; };
      if (t.t === 'id') switch (w) {
        case 'if': { this.next(); const c = this.expr(); this.accept('then'); this.accept(':'); const then = this.lineBlockPs(); const els = this.elsePs(); return N('If', { c, then, els }, l); }
        case 'while': { this.next(); const c = this.expr(); this.accept('do'); this.accept(':'); const body = this.blockPs(); this.endPs(['while']); return N('While', { c, body }, l); }
        case 'for': {
          this.next();
          if (this.accept('each') || this.accept('all') || (this.cur.t === 'id' && this.is('in', 1))) { const v = this.targetList(); this.expect('in'); const it = this.expr(); this.accept('do'); this.accept(':'); const body = this.blockPs(); this.endPs(['for']); return N('ForEach', { v, it, body }, l); }
          const v = this.next().v; const op = this.next(); if (!['=', '←', '<-', ':='].includes(op.v)) this.fail(`expected ← after FOR ${v}`, op);
          const a = this.expr(); let down = false; if (this.accept('downto')) down = true; else this.expect('to'); const b = this.expr(); let step = null; if (this.accept('step') || this.accept('by')) step = this.expr(); this.accept('do'); this.accept(':');
          const body = this.blockPs(); this.endPs(['for']); if (step && step.T === 'Num' && +step.v < 0) down = true; return N('ForRange', { v, a, b, step, incl: true, down, body }, l);
        }
        case 'repeat': { this.next(); this.accept(':'); const body = this.blockPs(); this.expect('until'); const c = this.expr(); return done(N('Repeat', { body, c }, l)); }
        case 'do': { this.next(); this.accept(':'); const body = this.blockPs(); if (this.accept('while')) { const c = this.expr(); return done(N('DoWhile', { body, c }, l)); } this.expect('until'); return done(N('Repeat', { body, c: this.expr() }, l)); }
        case 'loop': { this.next(); const body = this.blockPs(); this.endPs(['loop']); return N('While', { c: N('Bool', { v: true }, l), body }, l); }
        case 'case': case 'switch': { this.next(); const d = this.expr(); this.accept('of'); this.accept(':'); while (this.cur.t === 'nl') this.next(); const ind = this.cur.t === 'indent'; if (ind) this.next(); const cases = []; this.inCase = (this.inCase || 0) + 1; while (!this.eof() && !this.is('endcase') && !this.is('end') && this.cur.t !== 'dedent') { if (this.cur.t === 'nl') { this.next(); continue; } let test = null; if (this.accept('otherwise') || this.accept('default') || this.accept('else')) { this.accept(':'); } else { this.accept('case'); test = this.expr(); while (this.accept(',')) this.expr(); this.accept(':'); } const body = this.lineBlockPs(); cases.push({ test, body }); } this.inCase--; if (this.cur.t === 'dedent') this.next(); this.endPs(['case']); return N('Switch', { d, cases, arrow: true }, l); }
        case 'return': { this.next(); return done(N('Return', { e: this.cur.t === 'nl' || this.eof() || this.cur.t === 'dedent' ? null : this.exprList() }, l)); }
        case 'print': case 'output': case 'display': case 'write': case 'writeln': case 'show': case 'printf': case 'println': { this.next(); const args = []; if (this.cur.t !== 'nl') { const hasParen = this.is('('); const e = this.exprList(); args.push(...(e.T === 'Tuple' && !hasParen ? e.items : [e])); } return done(N('Expr', { e: N('Call', { f: N('Name', { id: 'print' }, l), args }, l) }, l)); }
        case 'input': case 'read': case 'get': case 'accept': case 'enter': { if (this.is('(', 1)) break; this.next(); const ts = []; do { ts.push(this.postfix()); } while (this.accept(',')); return done(ts.length === 1 ? this.mkAssign(ts[0], '=', N('Call', { f: N('Name', { id: 'input' }, l), args: [] }, l), l) : N('Block', { body: ts.map(x => this.mkAssign(x, '=', N('Call', { f: N('Name', { id: 'input' }, l), args: [] }, l), l)) }, l)); }
        case 'set': { this.next(); const target = this.postfix(); if (!this.accept('to')) { const op = this.next(); if (!['=', '←', '<-', ':='].includes(op.v)) this.fail('expected TO in SET … TO …', op); } return done(this.mkAssign(target, '=', this.expr(), l)); }
        case 'let': case 'declare': case 'var': case 'initialize': case 'initialise': { this.next(); const name = this.next(); let init = null; if (this.accept('as') || this.is(':')) { if (this.is(':')) this.next(); while (this.cur.t === 'id' && !this.is('←') && !this.is('=')) this.next(); } if (this.cur.t === 'op' && ['=', '←', '<-', ':='].includes(this.cur.v)) { this.next(); init = this.expr(); } else if (this.accept('to')) init = this.expr(); return done(N('Var', { name: name.v, init, vtype: null }, l)); }
        case 'increment': case 'decrement': { this.next(); const target = this.postfix(); let by = N('Num', { v: '1' }, l); if (this.accept('by')) by = this.expr(); return done(this.mkAssign(target, w === 'increment' ? '+=' : '-=', by, l)); }
        case 'add': { if (this.is('(', 1)) break; this.next(); const by = this.expr(); this.expect('to'); const target = this.postfix(); return done(this.mkAssign(target, '+=', by, l)); }
        case 'call': case 'perform': { this.next(); const e = this.postfix(); return done(N('Expr', { e: e.T === 'Call' ? e : N('Call', { f: e, args: [] }, l) }, l)); }
        case 'exchange': case 'swap': { this.next(); const a = this.postfix(); if (!this.accept('with') && !this.accept('and')) this.accept(','); const b = this.postfix(); return done(N('Expr', { e: N('Call', { f: N('Name', { id: 'swap' }, l), args: [a, b] }, l) }, l)); }
        case 'break': case 'exit': { this.next(); if (this.cur.t === 'id' && this.cur.line === l) this.next(); return done(N('Break', {}, l)); }
        case 'continue': { this.next(); return done(N('Continue', {}, l)); }
        case 'error': case 'throw': case 'raise': { this.next(); return done(N('Throw', { e: this.cur.t === 'nl' ? null : this.expr() }, l)); }
        case 'stop': case 'halt': { this.next(); return done(N('Return', { e: null }, l)); }
        case 'begin': { this.next(); const body = this.blockPs(); this.endPs([]); return N('Block', { body }, l); }
      }
      const e = this.exprList();
      if (this.is('to') && this.assignable(e) && false) { }
      const s = this.finishSimple(e, l);
      return done(s);
    }
    elsePs() {
      while (this.cur.t === 'nl') this.next();
      if (this.is('elseif') || this.is('elif') || (this.is('else') && this.is('if', 1))) { const l = this.cur.line; if (this.is('else')) this.next(); this.next(); const c = this.expr(); this.accept('then'); this.accept(':'); const then = this.lineBlockPs(); return [N('If', { c, then, els: this.elsePs(), elif: true }, l)]; }
      if (this.is('else')) { this.next(); this.accept(':'); const els = this.lineBlockPs(); this.endPs(['if']); return els; }
      this.endPs(['if']);
      return null;
    }
  }

  /** Parse source into { lang, tokens, body, errors }. */
  function parse(src, lang) {
    lang = !lang || lang === 'auto' ? detect(src) : lang;
    let tokens; try { tokens = lex(src, lang); } catch (e) { return { lang, tokens: [], body: [], errors: [{ line: e.line || 1, msg: e.message }] }; }
    const P = new Parser(tokens, lang);
    const body = lang === 'py' ? P.programPy() : lang === 'pseudo' ? P.programPs() : P.programC();
    return { lang, tokens, body, errors: P.errors };
  }

  VCS.codelab = { lex, detect, parse, Parser, canon };
})();
