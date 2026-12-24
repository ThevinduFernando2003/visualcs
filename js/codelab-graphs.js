/* VisualCS Code Lab analyses: printers, trees and graphs built from the codelab AST. Pure data, no DOM. */
(function () {
  const root = typeof window !== 'undefined' ? window : globalThis;
  const VCS = root.VCS = root.VCS || {};
  const CL = VCS.codelab = VCS.codelab || {};

  /* ============================================================ expression printer */
  const PREC = { Tern: 0, or: 1, and: 2, not: 3, cmp: 4, '|': 5, '^': 6, '&': 7, '<<': 8, '>>': 8, Range: 8, '+': 9, '-': 9, '*': 10, '/': 10, '%': 10, '//': 10, un: 11, '**': 12 };
  const CMP = new Set(['==', '!=', '<', '>', '<=', '>=', 'in', 'not in', 'is', 'is not']);
  const precOf = e => e.T === 'Bin' ? (CMP.has(e.op) ? PREC.cmp : PREC[e.op] != null ? PREC[e.op] : 9) : e.T === 'Un' ? (e.op === 'not' ? PREC.not : PREC.un) : e.T === 'Tern' || e.T === 'Lam' || e.T === 'Asg' ? 0 : e.T === 'Range' ? 8 : e.T === 'Tuple' ? -1 : 20;
  const OPMAP = {
    pseudo: { and: 'and', or: 'or', '==': '=', '!=': '≠', '<=': '≤', '>=': '≥', '%': 'mod', '//': 'div', '**': '^', 'is': '=', 'is not': '≠', 'in': '∈', 'not in': '∉' },
    py: {},
    js: { and: '&&', or: '||', '==': '===', '!=': '!==', is: '===', 'is not': '!==' },
    c: { and: '&&', or: '||' },
  };
  function quote(v) { return '"' + String(v).replace(/(^|[^\\])"/g, '$1\\"').replace(/\n/g, '\\n') + '"'; }
  function callName(f) { return f.T === 'Name' ? f.id : f.T === 'Mem' ? (callName(f.o) || '?') + '.' + f.p : null; }
  function exprStr(e, st, outer) {
    st = st || 'pseudo';
    if (!e) return '';
    const P = p => exprStr(e[p], st);
    const wrap = (s, mine) => (outer != null && mine < outer) || (e.paren && st !== 'pseudo' && false) ? `(${s})` : s;
    const sub = (x, min) => exprStr(x, st, min);
    switch (e.T) {
      case 'Num': return e.v;
      case 'Str': return quote(e.v);
      case 'Bool': return st === 'py' ? (e.v ? 'True' : 'False') : st === 'pseudo' ? (e.v ? 'TRUE' : 'FALSE') : String(e.v);
      case 'Null': return st === 'py' ? 'None' : st === 'pseudo' ? 'NIL' : 'null';
      case 'Name': return st === 'py' || st === 'js' || st === 'c' ? e.id.replace(/-/g, '_') : e.id;
      case 'Bin': {
        const mine = precOf(e), right = e.op === '**';
        if (st === 'js' && e.op === '//') return `Math.floor(${sub(e.l, 10)} / ${sub(e.r, 11)})`;
        if (st === 'js' && (e.op === 'in' || e.op === 'not in')) return `${e.op === 'not in' ? '!' : ''}${sub(e.r, 13)}.includes(${sub(e.l, 0)})`;
        if (st === 'c' && e.op === '**') return `pow(${sub(e.l, 0)}, ${sub(e.r, 0)})`;
        const op = (OPMAP[st] || {})[e.op] || e.op;
        return wrap(`${sub(e.l, right ? mine + 1 : mine)} ${op} ${sub(e.r, right ? mine : mine + 1)}`, mine);
      }
      case 'Un': {
        if (e.op === 'not') return wrap(st === 'js' || st === 'c' ? `!${sub(e.e, PREC.un)}` : `not ${sub(e.e, PREC.not)}`, st === 'js' || st === 'c' ? PREC.un : PREC.not);
        if (e.op === 'deref') return st === 'c' ? `*${sub(e.e, PREC.un)}` : sub(e.e, outer);
        if (e.op === 'addr') return st === 'c' ? `&${sub(e.e, PREC.un)}` : sub(e.e, outer);
        if (/^\(/.test(e.op)) { const ty = e.op.slice(1, -1); if (st === 'py') return `${/int|long|short|char|byte/.test(ty) ? 'int' : /float|double/.test(ty) ? 'float' : ty}(${sub(e.e, 0)})`; if (st === 'js') return /int|long|short|byte/.test(ty) ? `Math.trunc(${sub(e.e, 0)})` : sub(e.e, outer); return `${e.op}${sub(e.e, PREC.un)}`; }
        if (/^[a-z]/.test(e.op)) return wrap(`${e.op} ${sub(e.e, PREC.un)}`, PREC.un);
        return wrap(`${e.op}${sub(e.e, PREC.un)}`, PREC.un);
      }
      case 'Tern': return wrap(st === 'py' ? `${sub(e.a, 1)} if ${sub(e.c, 1)} else ${sub(e.b, 0)}` : st === 'pseudo' ? `(if ${sub(e.c, 0)} then ${sub(e.a, 0)} else ${sub(e.b, 0)})` : `${sub(e.c, 1)} ? ${sub(e.a, 0)} : ${sub(e.b, 0)}`, 0);
      case 'Call': {
        const n = callName(e.f), A = e.args.map(a => sub(a, 0)).join(', ');
        if (n === 'print' || n === 'console.log' || n === 'System.out.println' || n === 'println' || n === 'printf' || n === 'fmt.Println' || n === 'puts') return st === 'py' ? `print(${A})` : st === 'js' ? `console.log(${A})` : st === 'pseudo' ? `print(${A})` : `${n}(${A})`;
        if ((n === 'len' || n === 'length') && e.args.length === 1) return st === 'js' ? `${sub(e.args[0], 13)}.length` : st === 'py' ? `len(${A})` : `length(${A})`;
        if (e.f.T === 'Mem' && (e.f.p === 'append' || e.f.p === 'push' || e.f.p === 'add') && e.args.length === 1 && st !== 'c') return `${sub(e.f.o, 13)}.${st === 'py' ? 'append' : st === 'js' ? 'push' : 'append'}(${A})`;
        if (e.f.T === 'Mem' && (e.f.p === 'length' || e.f.p === 'size') && !e.args.length && st === 'py') return `len(${sub(e.f.o, 0)})`;
        return `${sub(e.f, 13)}(${A})`;
      }
      case 'Idx': return `${sub(e.o, 13)}[${e.i.T === 'Slice' ? sub(e.i, 0) : e.i.T === 'Tuple' ? e.i.items.map(x => sub(x, 0)).join(', ') : sub(e.i, 0)}]`;
      case 'Slice': return `${e.lo ? sub(e.lo, 0) : ''}:${e.hi ? sub(e.hi, 0) : ''}${e.step ? ':' + sub(e.step, 0) : ''}`;
      case 'Mem': if (st === 'py' && (e.p === 'length') ) return `len(${sub(e.o, 0)})`; if (st === 'pseudo' && e.p === 'length') return `${sub(e.o, 13)}.length`; return `${sub(e.o, 13)}.${e.p}`;
      case 'List': {
        if (e.comp) return sub(e.items[0], 0);
        const A = e.items.map(x => sub(x, 0)).join(', ');
        return st === 'c' && e.brace ? `{${A}}` : `[${A}]`;
      }
      case 'Dict': return `{${e.items.map(([k, v]) => `${sub(k, 0)}: ${sub(v, 0)}`).join(', ')}}`;
      case 'Tuple': { const A = e.items.map(x => sub(x, 0)).join(', '); return st === 'js' ? `[${A}]` : st === 'py' ? (outer != null && outer >= 0 || e.items.length < 2 ? `(${A}${e.items.length === 1 ? ',' : ''})` : A) : `(${A})`; }
      case 'Comp': { const gens = []; let x = e; while (x.T === 'Comp') { gens.unshift(x); x = x.elt; } const elt = sub(x, 0);
        if (st === 'py') return `[${elt} ${gens.map(g => `for ${sub(g.v, -1)} in ${sub(g.it, 1)}${g.c ? ' if ' + sub(g.c, 1) : ''}`).join(' ')}]`;
        if (st === 'js' && gens.length === 1) { const g = gens[0], v = sub(g.v, 0); return `${sub(g.it, 13)}${g.c ? `.filter(${v} => ${sub(g.c, 0)})` : ''}.map(${v} => ${elt})`; }
        return `{ ${elt} : ${gens.map(g => `${sub(g.v, 0)} ∈ ${sub(g.it, 0)}${g.c ? ', ' + sub(g.c, 0) : ''}`).join('; ')} }`; }
      case 'Lam': { const body = Array.isArray(e.body) ? (st === 'js' ? `{ ${e.body.map(s => stmtLabel(s, 'js')).join('; ')} }` : '…') : sub(e.body, 0);
        return wrap(st === 'py' ? `lambda ${e.params.join(', ')}: ${body}` : st === 'pseudo' ? `λ${e.params.join(', ')}. ${body}` : `(${e.params.join(', ')}) => ${body}`, 0); }
      case 'New': return st === 'py' ? `${e.ty}(${e.args.map(a => sub(a, 0)).join(', ')})` : `new ${e.ty}(${e.args.map(a => sub(a, 0)).join(', ')})`;
      case 'NewArr': { if (e.init) return sub(e.init, outer); const n = e.size ? sub(e.size, 0) : '0'; return st === 'py' ? `[0] * ${e.size ? sub(e.size, 10) : '0'}` : st === 'js' ? `new Array(${n}).fill(0)` : st === 'pseudo' ? `new array[${n}]` : `new ${e.ty}[${n}]`; }
      case 'Upd': { const t = sub(e.e, 13); return st === 'py' ? `(${t} := ${t} ${e.op[0]} 1)` : st === 'pseudo' ? `(${t} ← ${t} ${e.op[0]} 1)` : e.pre ? `${e.op}${t}` : `${t}${e.op}`; }
      case 'Asg': return `(${sub(e.t, 13)} ${st === 'py' ? ':=' : st === 'pseudo' ? '←' : e.op} ${sub(e.v, 0)})`;
      case 'Range': return st === 'py' ? `range(${sub(e.a, 0)}, ${sub(e.b, 0)})` : `${sub(e.a, 9)}..${sub(e.b, 9)}`;
      default: return '?';
    }
  }

  /* one-line statement labels, used for CFG nodes */
  function assignStr(s, st) {
    const A = st === 'pseudo' ? '←' : '=';
    const t = exprStr(s.t, st, st === 'py' ? -1 : 13);
    if (s.op !== '=' && s.op) { const op = s.op.slice(0, -1); return st === 'pseudo' ? `${t} ← ${t} ${(OPMAP.pseudo[op] || op)} ${exprStr(s.v, st, 10)}` : `${t} ${st === 'js' && op === '//' ? '=' : s.op} ${st === 'js' && op === '//' ? `Math.floor(${t} / ${exprStr(s.v, st, 11)})` : exprStr(s.v, st, -1)}`; }
    return `${t} ${A} ${exprStr(s.v, st, st === 'py' ? -1 : 0)}`;
  }
  function stmtLabel(s, st) {
    st = st || 'pseudo';
    switch (s.T) {
      case 'Assign': return assignStr(s, st);
      case 'Var': return s.init ? `${s.name} ${st === 'pseudo' ? '←' : '='} ${exprStr(s.init, st, 0)}` : `declare ${s.name}`;
      case 'Expr': return exprStr(s.e, st, 0);
      case 'Return': return s.e ? `return ${exprStr(s.e, st, -1)}` : 'return';
      case 'Break': return 'break';
      case 'Continue': return 'continue';
      case 'Throw': return s.e ? `throw ${exprStr(s.e, st, 0)}` : 'throw';
      case 'Pass': return 'pass';
      case 'RawS': return `⚠ ${s.text}`;
      default: return s.T;
    }
  }

  /* recognise for (i = a; i < b; i++) as a counted loop */
  function canonicalFor(s) {
    if (s.T !== 'For' || s.init.length !== 1 || s.upd.length !== 1 || !s.c || s.c.T !== 'Bin') return null;
    const I = s.init[0], v = I.T === 'Var' ? I.name : I.T === 'Assign' && I.op === '=' && I.t.T === 'Name' ? I.t.id : null, a = I.T === 'Var' ? I.init : I.v;
    if (!v || !a) return null;
    const c = s.c; if (!(c.l.T === 'Name' && c.l.id === v && ['<', '<=', '>', '>='].includes(c.op))) return null;
    const u = s.upd[0]; if (!(u.T === 'Assign' && u.t.T === 'Name' && u.t.id === v && (u.op === '+=' || u.op === '-=') && u.v.T === 'Num')) return null;
    const down = u.op === '-=', step = +u.v.v;
    if (down !== (c.op === '>' || c.op === '>=')) return null;
    if (assigns(s.body, v)) return null;
    return { v, a, b: c.r, incl: c.op === '<=' || c.op === '>=', down, step: step === 1 ? null : { T: 'Num', v: String(step) } };
  }
  function assigns(body, v) { let hit = false; walkStmts(body, s => { if ((s.T === 'Assign' && namesIn(s.t).includes(v)) || (s.T === 'Var' && s.name === v)) hit = true; }); return hit; }
  function walkStmts(body, fn) { for (const s of body || []) { if (!s) continue; fn(s); for (const k of ['then', 'els', 'body', 'orelse', 'init', 'upd', 'fin']) if (Array.isArray(s[k])) walkStmts(s[k], fn); if (s.cases) s.cases.forEach(c => walkStmts(c.body, fn)); if (s.handlers) s.handlers.forEach(h => walkStmts(h.body, fn)); if (s.members) walkStmts(s.members, fn); } }
  function namesIn(t) { return t.T === 'Name' ? [t.id] : t.T === 'Tuple' || t.T === 'List' ? t.items.flatMap(namesIn) : []; }
  const minus1 = (e, d) => {
    if (e.T === 'Num' && /^-?\d+$/.test(e.v)) return { T: 'Num', v: String(+e.v + d) };
    if (e.T === 'Bin' && (e.op === '+' || e.op === '-') && e.r.T === 'Num' && /^\d+$/.test(e.r.v)) { const k = (e.op === '+' ? +e.r.v : -e.r.v) + d; return k === 0 ? e.l : { T: 'Bin', op: k > 0 ? '+' : '-', l: e.l, r: { T: 'Num', v: String(Math.abs(k)) } }; }
    return { T: 'Bin', op: d < 0 ? '-' : '+', l: e, r: { T: 'Num', v: '1' } };
  };

  /* ============================================================ program printers */
  function toLang(body, st, srcLang) {
    const out = [], pad = n => '    '.repeat(n), E = (e, o) => exprStr(e, st, o == null ? 0 : o);
    const declared = [new Set()];
    const line = (n, s) => out.push(pad(n) + s);
    const isPrintCall = e => e && e.T === 'Call' && ['print', 'console.log', 'System.out.println', 'printf', 'println', 'fmt.Println', 'puts'].includes(callName(e.f));
    const isSwap = e => e && e.T === 'Call' && e.f.T === 'Name' && e.f.id === 'swap' && e.args.length === 2;
    function rangeHead(v, a, b, incl, down, step, n) {
      if (st === 'pseudo') { const bb = incl ? b : minus1(b, down ? 1 : -1); return `FOR ${v} ← ${E(a)} ${down ? 'DOWNTO' : 'TO'} ${E(bb)}${step && Math.abs(+step.v) !== 1 ? ` STEP ${Math.abs(+step.v)}` : ''} DO`; }
      if (st === 'py') { const bb = incl ? minus1(b, down ? -1 : 1) : b; const sv = step ? (down ? -Math.abs(+step.v) : Math.abs(+step.v)) : (down ? -1 : 1); const zero = a.T === 'Num' && a.v === '0' && sv === 1; return `for ${v} in range(${zero ? '' : E(a) + ', '}${E(bb)}${sv !== 1 ? ', ' + sv : ''}):`; }
      const cmp = down ? (incl ? '>=' : '>') : (incl ? '<=' : '<'), sv = step ? Math.abs(+step.v) : 1;
      return `for (let ${v} = ${E(a)}; ${v} ${cmp} ${E(b, 5)}; ${v}${down ? (sv === 1 ? '--' : ` -= ${sv}`) : (sv === 1 ? '++' : ` += ${sv}`)}) {`;
    }
    function block(body, n, inClass) {
      if (!body || !body.length) { if (st === 'py') line(n, 'pass'); return; }
      for (const s of body) stmt(s, n, inClass);
    }
    function close(n, word) { if (st === 'js') line(n, '}'); else if (st === 'pseudo') line(n, `END ${word}`); }
    function stmt(s, n, inClass) {
      switch (s.T) {
        case 'Fn': {
          let ps = s.params.slice();
          if (st === 'py' && inClass && ps[0] !== 'self') ps.unshift('self');
          if (st !== 'py' && ps[0] === 'self' && inClass) ps = ps.slice(1);
          let nm = inClass ? s.short : s.short || s.name; if (st !== 'pseudo') nm = nm.replace(/-/g, '_');
          if (st === 'py') line(n, `def ${nm}(${ps.join(', ')}):`); else if (st === 'js') line(n, inClass ? `${nm === '__init__' ? 'constructor' : nm}(${ps.join(', ')}) {` : `function ${nm}(${ps.join(', ')}) {`); else line(n, `${inClass ? 'METHOD' : 'FUNCTION'} ${nm}(${ps.join(', ')})`);
          declared.push(new Set(ps)); block(s.body, n + 1); declared.pop(); close(n, inClass ? 'METHOD' : 'FUNCTION'); if (!inClass) out.push(''); return;
        }
        case 'Class': {
          line(n, st === 'py' ? `class ${s.name}:` : st === 'js' ? `class ${s.name} {` : `CLASS ${s.name}`);
          const fieldInits = s.fields.filter(f => f.T === 'Var' || f.T === 'Assign');
          if (st === 'py' && fieldInits.length) fieldInits.forEach(f => line(n + 1, f.T === 'Var' ? `${f.name} = ${f.init ? E(f.init) : 'None'}` : stmtLabel(f, 'py')));
          else if (st === 'js') fieldInits.forEach(f => line(n + 1, f.T === 'Var' ? `${f.name}${f.init ? ' = ' + E(f.init) : ''};` : stmtLabel(f, 'js') + ';'));
          else if (st === 'pseudo') fieldInits.forEach(f => line(n + 1, `FIELD ${f.T === 'Var' ? f.name + (f.init ? ' ← ' + E(f.init) : '') : stmtLabel(f, 'pseudo')}`));
          if (!s.members.length && !fieldInits.length && st === 'py') line(n + 1, 'pass');
          s.members.forEach(m => stmt(m, n + 1, true)); close(n, 'CLASS'); out.push(''); return;
        }
        case 'Block': block(s.body, n, inClass); return;
        case 'Var': {
          if (st === 'js') { const d = declared[declared.length - 1]; const kw = d.has(s.name) ? '' : 'let '; d.add(s.name); line(n, `${kw}${s.name}${s.init ? ' = ' + E(s.init) : ''};`); return; }
          if (st === 'py') { line(n, `${s.name} = ${s.init ? E(s.init) : 'None'}`); return; }
          line(n, s.init ? `${s.name} ← ${E(s.init)}` : `DECLARE ${s.name}`); return;
        }
        case 'Assign': {
          if (st === 'js') {
            const d = declared[declared.length - 1], ns = s.op === '=' && (s.t.T === 'Name' || s.t.T === 'Tuple') ? namesIn(s.t) : [];
            const fresh = ns.length && ns.every(x => !d.has(x)); ns.forEach(x => d.add(x));
            line(n, `${fresh ? 'let ' : ''}${assignStr(s, 'js')};`); return;
          }
          line(n, assignStr(s, st)); return;
        }
        case 'Expr': {
          if (isSwap(s.e)) { const [a, b] = s.e.args.map(x => E(x, 13)); line(n, st === 'py' ? `${a}, ${b} = ${b}, ${a}` : st === 'js' ? `[${a}, ${b}] = [${b}, ${a}];` : `EXCHANGE ${a} WITH ${b}`); return; }
          if (st === 'pseudo' && isPrintCall(s.e)) { line(n, `PRINT ${s.e.args.map(a => E(a)).join(', ')}`); return; }
          line(n, E(s.e) + (st === 'js' ? ';' : '')); return;
        }
        case 'If': {
          const kw = st === 'py' ? ['if ', ':'] : st === 'js' ? ['if (', ') {'] : ['IF ', ' THEN'];
          line(n, kw[0] + E(s.c) + kw[1]); block(s.then, n + 1);
          let e = s.els;
          while (e && e.length === 1 && e[0].T === 'If') { const x = e[0]; line(n, st === 'py' ? `elif ${E(x.c)}:` : st === 'js' ? `} else if (${E(x.c)}) {` : `ELSE IF ${E(x.c)} THEN`); block(x.then, n + 1); e = x.els; }
          if (e && e.length) { line(n, st === 'py' ? 'else:' : st === 'js' ? '} else {' : 'ELSE'); block(e, n + 1); }
          close(n, 'IF'); return;
        }
        case 'While': line(n, st === 'py' ? `while ${E(s.c)}:` : st === 'js' ? `while (${E(s.c)}) {` : `WHILE ${E(s.c)} DO`); block(s.body, n + 1); close(n, 'WHILE'); return;
        case 'DoWhile': case 'Repeat': {
          const until = s.T === 'Repeat' ? s.c : { T: 'Un', op: 'not', e: s.c };
          if (st === 'py') { line(n, 'while True:'); block(s.body, n + 1); line(n + 1, `if ${E(until)}:`); line(n + 2, 'break'); return; }
          if (st === 'js') { line(n, 'do {'); block(s.body, n + 1); line(n, `} while (${E(s.T === 'Repeat' ? { T: 'Un', op: 'not', e: s.c } : s.c)});`); return; }
          line(n, 'REPEAT'); block(s.body, n + 1); line(n, `UNTIL ${E(until)}`); return;
        }
        case 'For': {
          const cf = canonicalFor(s);
          if (cf) { line(n, rangeHead(cf.v, cf.a, cf.b, cf.incl, cf.down, cf.step, n)); block(s.body, n + 1); close(n, 'FOR'); return; }
          if (st === 'js') { line(n, `for (${s.init.map(x => stmtLabel(x, 'js')).join(', ')}; ${E(s.c)}; ${s.upd.map(x => stmtLabel(x, 'js')).join(', ')}) {`); block(s.body, n + 1); line(n, '}'); return; }
          s.init.forEach(x => stmt(x, n)); line(n, st === 'py' ? `while ${E(s.c)}:` : `WHILE ${E(s.c)} DO`); block(s.body, n + 1); s.upd.forEach(x => stmt(x, n + 1)); close(n, 'WHILE'); return;
        }
        case 'ForRange': line(n, rangeHead(s.v, s.a, s.b, s.incl, s.down, s.step, n)); block(s.body, n + 1); close(n, 'FOR'); return;
        case 'ForEach': { const v = exprStr(s.v, st, -1); line(n, st === 'py' ? `for ${v} in ${E(s.it)}:` : st === 'js' ? `for (const ${v} of ${E(s.it)}) {` : `FOR EACH ${v} IN ${E(s.it)} DO`); block(s.body, n + 1); close(n, 'FOR'); return; }
        case 'Switch': {
          const strip = b => b.filter(x => x.T !== 'Break');
          if (st === 'py') { let first = true, any = false; for (const c of s.cases) { if (c.test) { line(n, `${first ? 'if' : 'elif'} ${E(s.d, 4)} == ${E(c.test, 5)}:`); first = false; any = true; } else { line(n, any ? 'else:' : 'if True:'); } block(strip(c.body), n + 1); } return; }
          if (st === 'js') { line(n, `switch (${E(s.d)}) {`); for (const c of s.cases) { line(n + 1, c.test ? `case ${E(c.test)}:` : 'default:'); block(c.body, n + 2); if (s.arrow && !(c.body.length && ['Break', 'Return', 'Throw'].includes(c.body[c.body.length - 1].T))) line(n + 2, 'break;'); } line(n, '}'); return; }
          line(n, `CASE ${E(s.d)} OF`); for (const c of s.cases) { line(n + 1, c.test ? `${E(c.test)}:` : 'OTHERWISE:'); block(strip(c.body), n + 2); } line(n, 'END CASE'); return;
        }
        case 'Try': {
          line(n, st === 'py' ? 'try:' : st === 'js' ? 'try {' : 'TRY'); block(s.body, n + 1);
          for (const h of s.handlers) { line(n, st === 'py' ? `except Exception${h.name ? ' as ' + h.name : ''}:` : st === 'js' ? `} catch (${h.name || 'err'}) {` : `CATCH ${h.name || 'error'}`); block(h.body, n + 1); }
          if (s.fin) { line(n, st === 'py' ? 'finally:' : st === 'js' ? '} finally {' : 'FINALLY'); block(s.fin, n + 1); }
          close(n, 'TRY'); return;
        }
        case 'Return': line(n, st === 'pseudo' ? `RETURN${s.e ? ' ' + exprStr(s.e, st, -1) : ''}` : `return${s.e ? ' ' + exprStr(s.e, st, st === 'py' ? -1 : 0) : ''}${st === 'js' ? ';' : ''}`); return;
        case 'Break': line(n, st === 'pseudo' ? 'BREAK' : st === 'js' ? 'break;' : 'break'); return;
        case 'Continue': line(n, st === 'pseudo' ? 'CONTINUE' : st === 'js' ? 'continue;' : 'continue'); return;
        case 'Throw': line(n, st === 'py' ? `raise ${s.e ? E(s.e) : 'Exception()'}` : st === 'js' ? `throw ${s.e ? E(s.e) : 'new Error()'};` : `ERROR ${s.e ? E(s.e) : ''}`); return;
        case 'Pass': line(n, st === 'py' ? 'pass' : st === 'js' ? '// pass' : 'SKIP'); return;
        case 'RawS': line(n, `${st === 'py' ? '#' : '//'} could not parse: ${s.text}`); return;
      }
    }
    block(body, 0);
    while (out.length && out[out.length - 1] === '') out.pop();
    return out.join('\n');
  }

  /* ============================================================ generic trees */
  const KIDS = {
    Fn: s => [['params', s.params.map(p => ({ T: 'Param', id: p }))], ['body', s.body]],
    Class: s => [['fields', s.fields], ['members', s.members]],
    Block: s => [['', s.body]],
    If: s => [['cond', s.c], ['then', s.then], ['else', s.els]],
    While: s => [['cond', s.c], ['body', s.body]],
    DoWhile: s => [['body', s.body], ['cond', s.c]],
    Repeat: s => [['body', s.body], ['until', s.c]],
    For: s => [['init', s.init], ['cond', s.c], ['update', s.upd], ['body', s.body]],
    ForRange: s => [['from', s.a], ['to', s.b], ['step', s.step], ['body', s.body]],
    ForEach: s => [['var', s.v], ['in', s.it], ['body', s.body]],
    Switch: s => [['on', s.d], ...s.cases.map(c => [c.test ? 'case' : 'default', [{ T: 'Case', test: c.test, body: c.body, line: s.line }]])],
    Case: s => [['test', s.test], ['body', s.body]],
    Try: s => [['body', s.body], ...s.handlers.map(h => ['catch', h.body]), ['finally', s.fin]],
    Return: s => [['', s.e]], Throw: s => [['', s.e]], Expr: s => [['', s.e]],
    Var: s => [['', s.init]], Assign: s => [['target', s.t], ['value', s.v]],
    Bin: e => [['', e.l], ['', e.r]], Un: e => [['', e.e]], Tern: e => [['cond', e.c], ['then', e.a], ['else', e.b]],
    Call: e => [['callee', e.f], ['args', e.args]], Idx: e => [['', e.o], ['index', e.i]], Mem: e => [['', e.o]],
    List: e => [['', e.items]], Tuple: e => [['', e.items]], Dict: e => [['', e.items.map(([k, v]) => ({ T: 'Pair', k, v }))]], Pair: e => [['key', e.k], ['value', e.v]],
    Comp: e => [['element', e.elt], ['for', e.v], ['in', e.it], ['if', e.c]], Lam: e => [['params', e.params.map(p => ({ T: 'Param', id: p }))], ['body', e.body]],
    New: e => [['args', e.args]], NewArr: e => [['size', e.size], ['init', e.init]], Upd: e => [['', e.e]], Asg: e => [['target', e.t], ['value', e.v]],
    Range: e => [['', e.a], ['', e.b]], Slice: e => [['lo', e.lo], ['hi', e.hi], ['step', e.step]],
  };
  const STMT_T = new Set(['Fn', 'Class', 'Block', 'If', 'While', 'DoWhile', 'Repeat', 'For', 'ForRange', 'ForEach', 'Switch', 'Case', 'Try', 'Return', 'Throw', 'Expr', 'Var', 'Assign', 'Break', 'Continue', 'Pass', 'RawS']);
  function nodeLabel(n) {
    switch (n.T) {
      case 'Fn': return { k: 'Function', v: n.short || n.name };
      case 'Class': return { k: n.kind === 'struct' ? 'Struct' : 'Class', v: n.name };
      case 'Param': return { k: 'Param', v: n.id };
      case 'Name': return { k: 'Name', v: n.id };
      case 'Num': return { k: 'Num', v: n.v };
      case 'Str': return { k: 'Str', v: quote(n.v.length > 14 ? n.v.slice(0, 13) + '…' : n.v) };
      case 'Bool': return { k: 'Bool', v: String(n.v) };
      case 'Null': return { k: 'Null', v: 'null' };
      case 'Bin': return { k: 'BinOp', v: n.op };
      case 'Un': return { k: 'UnOp', v: n.op };
      case 'Mem': return { k: 'Member', v: '.' + n.p };
      case 'Call': return { k: 'Call', v: callName(n.f) || '' };
      case 'Var': return { k: 'VarDecl', v: n.name + (n.vtype ? ' : ' + n.vtype : '') };
      case 'Assign': return { k: 'Assign', v: n.op === '=' ? '←' : n.op };
      case 'ForRange': return { k: 'ForRange', v: n.v + (n.incl ? ' (to, incl.)' : ' (range)') };
      case 'Upd': return { k: 'Update', v: n.op };
      case 'New': case 'NewArr': return { k: n.T, v: n.ty };
      case 'Asg': return { k: 'AssignExpr', v: n.op };
      case 'Case': return { k: n.test ? 'Case' : 'Default', v: '' };
      case 'RawS': return { k: 'Error', v: n.text.slice(0, 18) };
      default: return { k: n.T, v: '' };
    }
  }
  /** AST as a plain tree: { k, v, edge, line, kind: 'stmt'|'expr'|'leaf', kids } */
  function astTree(body, opts) {
    opts = opts || {}; let count = 0; const cap = opts.cap || 600;
    const mk = (n, edge) => {
      if (count++ > cap) return { k: '…', v: '', edge, kind: 'leaf', kids: [] };
      const L = nodeLabel(n), f = KIDS[n.T], kids = [];
      if (f) for (const [edge2, c] of f(n)) {
        if (c == null) continue;
        if (Array.isArray(c)) { if (!c.length) continue; if (edge2 && c.length > 1 && STMT_T.has(c[0].T) || edge2 === 'args' || edge2 === 'params' || edge2 === 'init' || edge2 === 'update' || edge2 === 'fields' || edge2 === 'members') kids.push({ k: edge2 === 'args' ? 'Args' : edge2 === 'params' ? 'Params' : 'Block', v: '', edge: edge2, kind: 'group', kids: c.map(x => mk(x, '')) }); else c.forEach(x => kids.push(mk(x, edge2))); }
        else kids.push(mk(c, edge2));
      }
      return { k: L.k, v: L.v, edge, line: n.line, kind: STMT_T.has(n.T) ? 'stmt' : kids.length ? 'expr' : 'leaf', kids };
    };
    return { k: 'Program', v: '', kind: 'stmt', kids: body.map(s => mk(s, '')) };
  }

  /** Concrete parse tree of one expression under the classic layered grammar. */
  const LEVELS = [
    { nt: 'Expr', name: 'Or', ops: ['or'] }, { nt: 'And', ops: ['and'] }, { nt: 'Not', ops: [] }, { nt: 'Rel', ops: [...CMP] },
    { nt: 'E', ops: ['+', '-', '|', '^', '&', '<<', '>>'] }, { nt: 'T', ops: ['*', '/', '%', '//'] }, { nt: 'U', ops: [] }, { nt: 'P', ops: ['**'] }, { nt: 'F', ops: [] },
  ];
  const lvlOf = e => { if (e.T === 'Bin') { if (e.op === 'or') return 0; if (e.op === 'and') return 1; if (CMP.has(e.op)) return 3; if (['+', '-', '|', '^', '&', '<<', '>>'].includes(e.op)) return 4; if (['*', '/', '%', '//'].includes(e.op)) return 5; if (e.op === '**') return 7; } if (e.T === 'Un') return e.op === 'not' ? 2 : 6; return 8; };
  const PROD = { Expr: 'Expr → Expr or And | And', And: 'And → And and Not | Not', Not: 'Not → not Not | Rel', Rel: 'Rel → Rel relop E | E', E: 'E → E + T | E − T | T', T: 'T → T * F | T / F | T mod F | F', U: 'U → − U | P', P: 'P → F ^ U | F', F: 'F → ( E ) | id | num | id ( args ) | F [ E ]' };
  function parseTree(e, st) {
    st = st || 'pseudo';
    const used = new Set(); (function scan(x) { if (!x) return; used.add(lvlOf(x)); if (x.T === 'Bin') { scan(x.l); scan(x.r); } else if (x.T === 'Un') scan(x.e); else if (x.T === 'Call') x.args.forEach(scan); else if (x.T === 'Idx') { scan(x.o); scan(x.i); } })(e);
    const top = Math.min(4, ...used);
    const active = LEVELS.map((L, i) => i).filter(i => i >= top && (used.has(i) || i === 4 || i === 5 || i === 8));
    const next = lv => active[active.indexOf(lv) + 1];
    const name = lv => { const nt = LEVELS[lv].nt; return nt; };
    const term = (v, tk) => ({ k: v, v: '', kind: 'term', tk, kids: [] });
    const opText = op => (OPMAP[st] || {})[op] || op;
    function at(x, lv) {
      const L = lvlOf(x), nt = name(lv);
      if (lv === 8) return { k: 'F', v: '', kind: 'nt', kids: factor(x) };
      if (L !== lv) return { k: nt, v: '', kind: 'nt', kids: [at(x, next(lv))] };
      if (x.T === 'Bin') { const right = x.op === '**'; return { k: nt, v: '', kind: 'nt', kids: right ? [at(x.l, next(lv)), term(opText(x.op), 'op'), at(x.r, lv === 7 && active.includes(6) ? 6 : lv)] : [at(x.l, lv), term(opText(x.op), 'op'), at(x.r, next(lv))] }; }
      if (x.T === 'Un') return { k: nt, v: '', kind: 'nt', kids: [term(x.op === 'not' ? (st === 'js' || st === 'c' ? '!' : 'not') : x.op, 'op'), at(x.e, lv)] };
      return { k: nt, v: '', kind: 'nt', kids: [at(x, next(lv))] };
    }
    function factor(x) {
      if (x.T === 'Name') return [term(x.id, 'id')];
      if (x.T === 'Num') return [term(x.v, 'num')];
      if (x.T === 'Str' || x.T === 'Bool' || x.T === 'Null') return [term(exprStr(x, st), 'lit')];
      if (x.T === 'Bin' || x.T === 'Un') return [term('(', 'p'), at(x, top), term(')', 'p')];
      if (x.T === 'Call') return [term(callName(x.f) || exprStr(x.f, st), 'id'), term('(', 'p'), ...x.args.flatMap((a, i) => i ? [term(',', 'p'), at(a, top)] : [at(a, top)]), term(')', 'p')];
      if (x.T === 'Idx') return [{ k: 'F', v: '', kind: 'nt', kids: factor(x.o) }, term('[', 'p'), at(x.i, top), term(']', 'p')];
      if (x.T === 'Mem') return [{ k: 'F', v: '', kind: 'nt', kids: factor(x.o) }, term('.', 'p'), term(x.p, 'id')];
      return [term(exprStr(x, st).slice(0, 20), 'lit')];
    }
    const tree = at(e, top);
    const leaves = []; let count = 0; (function L(t) { count++; if (t.kind === 'term') leaves.push(t.k); t.kids.forEach(L); })(tree);
    const fix = s => active.includes(6) ? s : s.replace(/\bU\b/g, active.includes(7) ? 'P' : 'F');
    const grammar = active.map(i => { let g = PROD[LEVELS[i].nt]; if (LEVELS[i].nt === 'T') g = active.includes(6) ? 'T → T * U | T / U | T mod U | U' : active.includes(7) ? 'T → T * P | T / P | T mod P | P' : g; if (LEVELS[i].nt === 'F' && top < 4) g = g.replace('( E )', `( ${LEVELS[top].nt} )`); return fix(g); });
    return { tree, start: LEVELS[top].nt, yield: leaves.join(' '), count, grammar };
  }
  const GRAMMAR = Object.values(PROD);

  /** Every expression in the program, for the parse-tree picker. */
  function allExprs(body) {
    const out = [];
    const add = (e, where) => { if (e && (e.T === 'Bin' || e.T === 'Un' || e.T === 'Call' || e.T === 'Tern')) out.push({ e, where, line: e.line }); };
    walkStmts(body, s => {
      if (s.T === 'If' || s.T === 'While' || s.T === 'DoWhile' || s.T === 'Repeat' || s.T === 'For') add(s.c, s.T === 'If' ? 'condition' : 'loop test');
      if (s.T === 'Assign') add(s.v, 'right-hand side'); if (s.T === 'Var') add(s.init, 'initial value');
      if (s.T === 'Return') add(s.e, 'return value'); if (s.T === 'Expr') add(s.e, 'expression');
      if (s.T === 'ForRange') { add(s.a, 'loop start'); add(s.b, 'loop bound'); }
    });
    return out;
  }

  /* ============================================================ uses and defs */
  function usesOf(e, out, bound) {
    if (!e) return out; bound = bound || new Set();
    switch (e.T) {
      case 'Name': if (!bound.has(e.id)) out.add(e.id); break;
      case 'Call': if (e.f.T !== 'Name') usesOf(e.f, out, bound); e.args.forEach(a => usesOf(a, out, bound)); break;
      case 'Mem': usesOf(e.o, out, bound); break;
      case 'Bin': usesOf(e.l, out, bound); usesOf(e.r, out, bound); break;
      case 'Un': case 'Upd': usesOf(e.e, out, bound); break;
      case 'Tern': usesOf(e.c, out, bound); usesOf(e.a, out, bound); usesOf(e.b, out, bound); break;
      case 'Idx': usesOf(e.o, out, bound); usesOf(e.i, out, bound); break;
      case 'Slice': usesOf(e.lo, out, bound); usesOf(e.hi, out, bound); usesOf(e.step, out, bound); break;
      case 'List': case 'Tuple': e.items.forEach(x => usesOf(x, out, bound)); break;
      case 'Dict': e.items.forEach(([k, v]) => { usesOf(k, out, bound); usesOf(v, out, bound); }); break;
      case 'Comp': { const b2 = new Set(bound); namesIn(e.v).forEach(x => b2.add(x)); usesOf(e.it, out, bound); usesOf(e.elt, out, b2); usesOf(e.c, out, b2); break; }
      case 'Lam': { const b2 = new Set([...bound, ...e.params]); if (!Array.isArray(e.body)) usesOf(e.body, out, b2); break; }
      case 'New': e.args.forEach(a => usesOf(a, out, bound)); break;
      case 'NewArr': usesOf(e.size, out, bound); usesOf(e.init, out, bound); break;
      case 'Asg': usesOf(e.v, out, bound); targetUses(e.t, out, bound); if (e.op !== '=') namesIn(e.t).forEach(x => out.add(x)); break;
      case 'Range': usesOf(e.a, out, bound); usesOf(e.b, out, bound); break;
    }
    return out;
  }
  function targetUses(t, out, bound) { if (t.T === 'Idx') { usesOf(t.o, out, bound); usesOf(t.i, out, bound); } else if (t.T === 'Mem') usesOf(t.o, out, bound); else if (t.T === 'Tuple' || t.T === 'List') t.items.forEach(x => targetUses(x, out, bound)); }
  function exprDefs(e, out) { if (!e || typeof e !== 'object') return out; if (e.T === 'Upd') { namesIn(e.e).forEach(x => out.push({ v: x, weak: false })); } if (e.T === 'Asg') targetDefs(e.t, out); for (const k in e) { const v = e[k]; if (k === 'body' && e.T === 'Lam') continue; if (v && typeof v === 'object') { if (Array.isArray(v)) v.forEach(x => x && typeof x === 'object' && (Array.isArray(x) ? x.forEach(y => exprDefs(y, out)) : exprDefs(x, out))); else if (v.T) exprDefs(v, out); } } return out; }
  function targetDefs(t, out) { if (t.T === 'Name') out.push({ v: t.id, weak: false }); else if (t.T === 'Tuple' || t.T === 'List') t.items.forEach(x => targetDefs(x, out)); else if (t.T === 'Idx' || t.T === 'Mem') { let b = t; while (b.T === 'Idx' || b.T === 'Mem') b = b.o; if (b.T === 'Name') out.push({ v: b.id, weak: true }); } }

  /* ============================================================ control-flow graph */
  function units(body) {
    const fns = [], top = [];
    const visit = (list, cls) => { for (const s of list) { if (s.T === 'Fn') fns.push(s); else if (s.T === 'Class') { visit(s.members, s.name); } else if (!cls) top.push(s); } };
    visit(body);
    walkStmts(top, s => { if (s.T === 'Fn') fns.push(s); });
    const U = fns.map(f => ({ name: f.name, short: f.short || f.name, params: f.params, body: f.body, line: f.line, fn: f }));
    const real = top.filter(s => !['Fn', 'Class'].includes(s.T));
    if (real.length) U.push({ name: U.length ? '(main program)' : '(program)', short: '(main)', params: [], body: real, line: real[0].line, top: true });
    return U;
  }

  function buildCFG(unit, st) {
    st = st || 'pseudo';
    const nodes = [], edges = [];
    const add = (kind, label, line, extra) => { const n = Object.assign({ id: nodes.length, kind, label, line }, extra || {}); nodes.push(n); return n.id; };
    const link = (from, to, label, back) => { if (!edges.some(e => e.from === from && e.to === to && e.label === (label || ''))) edges.push({ from, to, label: label || '', back: !!back }); };
    const entry = add('entry', unit.top ? 'start' : `${unit.short}(${unit.params.join(', ')})`, unit.line, { defs: unit.params.map(p => ({ v: p, weak: false })), uses: [] });
    const exit = add('exit', 'end', null, { defs: [], uses: [] });
    const connect = (preds, to) => preds.forEach(([p, l]) => link(p, to, l));
    const loops = [];
    const du = (defs, usesSet) => ({ defs, uses: [...usesSet] });
    function simple(s, preds) {
      let defs = [], U = new Set(), kind = 'stmt';
      if (s.T === 'Assign') { usesOf(s.v, U); targetUses(s.t, U); if (s.op !== '=') namesIn(s.t).forEach(x => U.add(x)); targetDefs(s.t, defs); exprDefs(s.v, defs); }
      else if (s.T === 'Var') { if (s.init) { usesOf(s.init, U); defs.push({ v: s.name, weak: false }); exprDefs(s.init, defs); } else kind = 'decl'; }
      else if (s.T === 'Expr') { usesOf(s.e, U); exprDefs(s.e, defs); if (s.e.T === 'Call' && s.e.f.T === 'Name' && s.e.f.id === 'swap') s.e.args.forEach(a => targetDefs(a, defs)); if (s.e.T === 'Call' && /^(input|read|scanf|cin)/.test(callName(s.e.f) || '')) kind = 'io'; if (s.e.T === 'Call' && /print|console\.log|println|printf|puts|write/.test(callName(s.e.f) || '')) kind = 'io'; }
      else if (s.T === 'Return' || s.T === 'Throw') { usesOf(s.e, U); exprDefs(s.e, defs); }
      if (s.T === 'Assign' && s.v.T === 'Call' && /^input$/.test(callName(s.v.f) || '')) kind = 'io';
      const id = add(kind, stmtLabel(s, st), s.line, Object.assign(du(defs, U), { stmt: s }));
      connect(preds, id); return id;
    }
    function cond(e, label, preds, extra) { const U = usesOf(e, new Set()); const id = add('cond', label || exprStr(e, st), e && e.line, Object.assign({ defs: exprDefs(e, []), uses: [...U], expr: e }, extra || {})); connect(preds, id); return id; }
    function seq(list, preds) { for (const s of list || []) preds = one(s, preds); return preds; }
    const firstAfter = n0 => nodes.length > n0 ? n0 : null;
    function one(s, preds) {
      switch (s.T) {
        case 'Fn': case 'Class': case 'Pass': return preds;
        case 'Block': return seq(s.body, preds);
        case 'Var': if (!s.init) { const id = simple(s, preds); return [[id, '']]; } return [[simple(s, preds), '']];
        case 'Assign': case 'Expr': case 'RawS': return [[simple(s, preds), '']];
        case 'Return': { const id = simple(s, preds); nodes[id].kind = 'return'; link(id, exit); return []; }
        case 'Throw': { const id = simple(s, preds); nodes[id].kind = 'throw'; link(id, exit, 'throw'); return []; }
        case 'Break': { const id = add('jump', 'break', s.line, { defs: [], uses: [] }); connect(preds, id); const L = loops[loops.length - 1]; if (L) L.breaks.push([id, '']); return []; }
        case 'Continue': { const id = add('jump', 'continue', s.line, { defs: [], uses: [] }); connect(preds, id); const L = [...loops].reverse().find(x => x.cont != null || x.contList); if (L) { if (L.contList) L.contList.push([id, '']); else link(id, L.cont, '', true); } return []; }
        case 'If': {
          const c = cond(s.c, null, preds, { stmt: s });
          const t = seq(s.then, [[c, 'T']]);
          const f = s.els && s.els.length ? seq(s.els, [[c, 'F']]) : [[c, 'F']];
          return t.concat(f);
        }
        case 'While': {
          const c = cond(s.c, null, preds, { stmt: s, loop: true });
          const L = { breaks: [], cont: c }; loops.push(L);
          const outs = seq(s.body, [[c, 'T']]); loops.pop();
          outs.forEach(([p, l]) => link(p, c, l, true));
          let exits = [[c, 'F']]; if (s.orelse) exits = seq(s.orelse, exits);
          return exits.concat(L.breaks);
        }
        case 'DoWhile': case 'Repeat': {
          const n0 = nodes.length, L = { breaks: [], contList: [] }; loops.push(L);
          const outs = seq(s.body, preds); loops.pop();
          const start = firstAfter(n0);
          const c = cond(s.c, s.T === 'Repeat' ? `until ${exprStr(s.c, st)}` : null, outs.concat(L.contList), { stmt: s, loop: true });
          const again = s.T === 'Repeat' ? 'F' : 'T', done = s.T === 'Repeat' ? 'T' : 'F';
          link(c, start != null && start !== c ? start : c, again, true);
          if (start == null) connect(preds, c);
          return [[c, done]].concat(L.breaks);
        }
        case 'For': {
          let p = seq(s.init, preds);
          const c = cond(s.c, null, p, { stmt: s, loop: true });
          const L = { breaks: [], contList: [] }; loops.push(L);
          const outs = seq(s.body, [[c, 'T']]); loops.pop();
          let up = outs.concat(L.contList);
          if (s.upd.length) { const n0 = nodes.length; up = seq(s.upd, up); for (let k = n0; k < nodes.length; k++) nodes[k].kind = 'stmt'; }
          up.forEach(([q, l]) => link(q, c, l, true));
          return [[c, 'F']].concat(L.breaks);
        }
        case 'ForRange': {
          const step = s.step ? exprStr(s.step, st) : (s.down ? '-1' : '1');
          const init = add('stmt', `${s.v} ${st === 'pseudo' ? '←' : '='} ${exprStr(s.a, st)}`, s.line, { defs: [{ v: s.v, weak: false }], uses: [...usesOf(s.a, new Set())], stmt: s });
          connect(preds, init);
          const cmpOp = s.down ? (s.incl ? '>=' : '>') : (s.incl ? '<=' : '<');
          const cexpr = { T: 'Bin', op: cmpOp, l: { T: 'Name', id: s.v }, r: s.b, line: s.line };
          const c = cond(cexpr, null, [[init, '']], { stmt: s, loop: true });
          const L = { breaks: [], contList: [] }; loops.push(L);
          const outs = seq(s.body, [[c, 'T']]); loops.pop();
          const sv = s.step ? s.step : { T: 'Num', v: '1' };
          const inc = add('stmt', st === 'pseudo' ? `${s.v} ← ${s.v} ${s.down && !s.step ? '-' : '+'} ${s.step ? exprStr(s.step, st, 9) : '1'}` : `${s.v} ${s.down && !s.step ? '-=' : '+='} ${s.step ? exprStr(s.step, st) : '1'}`, s.line, { defs: [{ v: s.v, weak: false }], uses: [s.v, ...usesOf(s.step, new Set())] });
          connect(outs.concat(L.contList), inc); link(inc, c, '', true); void step; void sv;
          let exits = [[c, 'F']]; if (s.orelse) exits = seq(s.orelse, exits);
          return exits.concat(L.breaks);
        }
        case 'ForEach': {
          const U = usesOf(s.it, new Set()), D = []; targetDefs(s.v, D);
          const c = add('cond', `${exprStr(s.v, st, -1)} ${st === 'pseudo' ? '∈' : 'in'} ${exprStr(s.it, st)} ?`, s.line, { defs: D, uses: [...U], stmt: s, loop: true, foreach: true });
          connect(preds, c);
          const L = { breaks: [], cont: c }; loops.push(L);
          const outs = seq(s.body, [[c, 'T']]); loops.pop();
          outs.forEach(([p, l]) => link(p, c, l, true));
          let exits = [[c, 'F']]; if (s.orelse) exits = seq(s.orelse, exits);
          return exits.concat(L.breaks);
        }
        case 'Switch': {
          const c = cond(s.d, `switch ${exprStr(s.d, st)}`, preds, { stmt: s, multi: true });
          const L = { breaks: [], cont: null, isSwitch: true }; const outer = [...loops].reverse().find(x => !x.isSwitch);
          if (outer) { L.cont = outer.cont; if (outer.contList) L.contList = outer.contList; }
          loops.push(L);
          let fall = [], hasDefault = false;
          for (const cs of s.cases) {
            if (!cs.test) hasDefault = true;
            const lab = cs.test ? exprStr(cs.test, st) : 'default';
            const outs = seq(cs.body, [[c, lab]].concat(fall));
            fall = s.arrow ? [] : outs;
            if (s.arrow) L.breaks.push(...outs);
          }
          loops.pop();
          const exits = L.breaks.concat(fall);
          if (!hasDefault) exits.push([c, 'default']);
          return exits;
        }
        case 'Try': {
          const t = add('stmt', 'try', s.line, { defs: [], uses: [], kind2: 'try' }); connect(preds, t);
          let outs = seq(s.body, [[t, '']]);
          for (const h of s.handlers) outs = outs.concat(seq(h.body, [[t, 'catch']]));
          if (s.fin) outs = seq(s.fin, outs);
          return outs;
        }
      }
      return preds;
    }
    const outs = seq(unit.body, [[entry, '']]);
    connect(outs, exit);
    // reachability from entry
    const succ = nodes.map(() => []), pred = nodes.map(() => []);
    edges.forEach(e => { succ[e.from].push(e.to); pred[e.to].push(e.from); });
    const seen = new Set([entry]), q = [entry]; while (q.length) { const u = q.shift(); for (const v of succ[u]) if (!seen.has(v)) { seen.add(v); q.push(v); } }
    nodes.forEach(n => { n.reachable = seen.has(n.id); });
    return { unit, nodes, edges, entry, exit, succ, pred };
  }

  /* ---------- graph algorithms on any {nodes, succ, pred} ---------- */
  function rpo(succ, start) { const seen = new Set(), post = []; (function dfs(u) { seen.add(u); for (const v of succ[u]) if (!seen.has(v)) dfs(v); post.push(u); })(start); return post.reverse(); }
  /** Cooper–Harvey–Kennedy iterative dominators. Returns idom array (null for unreachable). */
  function dominators(succ, pred, start) {
    const order = rpo(succ, start), idx = new Map(order.map((u, i) => [u, i]));
    const idom = new Array(succ.length).fill(null); idom[start] = start;
    const inter = (a, b) => { while (a !== b) { while (idx.get(a) > idx.get(b)) a = idom[a]; while (idx.get(b) > idx.get(a)) b = idom[b]; } return a; };
    let changed = true, rounds = 0;
    while (changed) { changed = false; rounds++; for (const b of order) { if (b === start) continue; let nd = null; for (const p of pred[b]) if (idom[p] != null && idx.has(p)) nd = nd == null ? p : inter(p, nd); if (nd != null && idom[b] !== nd) { idom[b] = nd; changed = true; } } }
    return { idom, order, rounds };
  }
  function domSets(idom, start) { return idom.map((d, u) => { if (d == null) return null; const s = [u]; let x = u; while (x !== start) { x = idom[x]; s.push(x); } return s.reverse(); }); }
  function frontiers(pred, idom) { const DF = idom.map(() => new Set()); idom.forEach((d, b) => { if (d == null || pred[b].length < 2) return; for (const p of pred[b]) { if (idom[p] == null) continue; let r = p; while (r !== idom[b]) { DF[r].add(b); if (r === idom[r]) break; r = idom[r]; } } }); return DF.map(s => [...s].sort((a, b) => a - b)); }
  const dominates = (idom, a, b) => { let x = b; for (let g = 0; g < 1e4 && x != null; g++) { if (x === a) return true; if (idom[x] === x) return false; x = idom[x]; } return false; };
  function naturalLoops(g, idom) {
    const L = [];
    g.edges.forEach(e => { if (idom[e.from] == null || !dominates(idom, e.to, e.from)) return; const body = new Set([e.to, e.from]), st = [e.from]; while (st.length) { const u = st.pop(); if (u === e.to) continue; for (const p of g.pred[u]) if (!body.has(p) && idom[p] != null) { body.add(p); st.push(p); } } const old = L.find(l => l.header === e.to); if (old) { old.latches.push(e.from); old.body = [...new Set(old.body.concat([...body]))].sort((a, b) => a - b); } else L.push({ header: e.to, latch: e.from, latches: [e.from], body: [...body].sort((a, b) => a - b) }); });
    return L;
  }
  function tarjan(succ) { let index = 0; const st = [], on = new Set(), idx = new Map(), low = new Map(), out = []; const sc = v => { idx.set(v, index); low.set(v, index); index++; st.push(v); on.add(v); for (const w of succ[v]) { if (!idx.has(w)) { sc(w); low.set(v, Math.min(low.get(v), low.get(w))); } else if (on.has(w)) low.set(v, Math.min(low.get(v), idx.get(w))); } if (low.get(v) === idx.get(v)) { const comp = []; let w; do { w = st.pop(); on.delete(w); comp.push(w); } while (w !== v); out.push(comp); } }; succ.forEach((_, v) => { if (!idx.has(v)) sc(v); }); return out; }

  /** All the control analyses on one CFG. */
  function controlAnalysis(g) {
    const n = g.nodes.length;
    const D = dominators(g.succ, g.pred, g.entry);
    // post-dominators: reverse graph from exit, with augmented edge entry → exit
    const rs = g.pred.map(a => a.slice()), rp = g.succ.map(a => a.slice());
    rs[g.exit].push(g.entry); rp[g.entry].push(g.exit);
    const P = dominators(rs, rp, g.exit);
    const loops = naturalLoops(g, D.idom);
    const backSet = new Set(loops.flatMap(l => l.latches.map(x => `${x}>${l.header}`)));
    g.edges.forEach(e => { e.back = backSet.has(`${e.from}>${e.to}`); });
    const DF = frontiers(g.pred, D.idom);
    // control dependence: for each edge a→b where b does not post-dominate a
    const cd = [], aug = g.edges.concat([{ from: g.entry, to: g.exit, label: 'F', virtual: true }]);
    const ipd = P.idom;
    for (const e of aug) {
      if (ipd[e.from] == null || ipd[e.to] == null) continue;
      if (e.from !== g.exit && dominates(ipd, e.to, e.from) && e.to !== e.from) continue;
      let r = e.to; const stop = ipd[e.from];
      for (let guard = 0; r != null && r !== stop && guard < n + 2; guard++) { if (!cd.some(x => x.from === e.from && x.to === r && x.label === e.label)) cd.push({ from: e.from, to: r, label: e.label || '' }); if (ipd[r] === r) break; r = ipd[r]; }
    }
    // edges E, nodes N, connected components P (weak, over reachable-or-not nodes)
    const comp = new Array(n).fill(-1); let pc = 0; const und = g.nodes.map(() => []); g.edges.forEach(e => { und[e.from].push(e.to); und[e.to].push(e.from); });
    for (let s = 0; s < n; s++) if (comp[s] < 0) { const q = [s]; comp[s] = pc; while (q.length) { const u = q.pop(); for (const v of und[u]) if (comp[v] < 0) { comp[v] = pc; q.push(v); } } pc++; }
    const decisions = g.nodes.filter(x => x.kind === 'cond').reduce((a, x) => a + Math.max(1, g.succ[x.id].length - 1), 0);
    return { idom: D.idom, ipdom: P.idom, rounds: D.rounds, loops, DF, cd, E: g.edges.length, N: n, P: pc, cyclomatic: g.edges.length - n + 2 * pc, decisions, domSets: domSets(D.idom, g.entry) };
  }

  /** Reaching definitions, liveness, def–use chains and warnings. */
  function dataFlow(g) {
    const n = g.nodes.length, defs = [];
    const locals = new Set(); g.nodes.forEach(x => (x.defs || []).forEach(d => locals.add(d.v)));
    g.nodes.forEach(x => { if (x.kind === 'decl' && x.stmt) locals.add(x.stmt.name); });
    // pseudo-definitions at entry stand for "no value yet"
    const params = new Set(g.unit.params);
    [...locals].filter(v => !params.has(v) && !g.unit.top).forEach(v => defs.push({ id: defs.length, v, node: g.entry, undef: true, weak: false }));
    g.nodes.forEach(x => (x.defs || []).forEach(d => defs.push({ id: defs.length, v: d.v, node: x.id, weak: d.weak })));
    const byVar = new Map(); defs.forEach(d => { if (!byVar.has(d.v)) byVar.set(d.v, []); byVar.get(d.v).push(d.id); });
    const gen = g.nodes.map(() => new Set()), kill = g.nodes.map(() => new Set());
    g.nodes.forEach(x => { const mine = defs.filter(d => d.node === x.id); const last = new Map(); mine.forEach(d => last.set(d.v, d)); for (const d of last.values()) { gen[x.id].add(d.id); if (!d.weak) byVar.get(d.v).forEach(o => { if (o !== d.id) kill[x.id].add(o); }); } mine.filter(d => d.weak).forEach(d => gen[x.id].add(d.id)); });
    const IN = g.nodes.map(() => new Set()), OUT = g.nodes.map(x => new Set(gen[x.id]));
    const order = rpo(g.succ, g.entry); let changed = true, rdRounds = 0;
    while (changed) { changed = false; rdRounds++; for (const b of order) { const inn = new Set(); g.pred[b].forEach(p => OUT[p].forEach(d => inn.add(d))); const out = new Set(gen[b]); inn.forEach(d => { if (!kill[b].has(d)) out.add(d); }); IN[b] = inn; if (out.size !== OUT[b].size || [...out].some(d => !OUT[b].has(d))) { OUT[b] = out; changed = true; } } }
    // liveness (backward)
    const use = g.nodes.map(x => new Set(x.uses || [])), def = g.nodes.map(x => new Set((x.defs || []).filter(d => !d.weak).map(d => d.v)));
    const LIN = g.nodes.map(() => new Set()), LOUT = g.nodes.map(() => new Set());
    const rev = order.slice().reverse(); changed = true; let lvRounds = 0;
    while (changed) { changed = false; lvRounds++; for (const b of rev) { const out = new Set(); g.succ[b].forEach(s => LIN[s].forEach(v => out.add(v))); const inn = new Set(use[b]); out.forEach(v => { if (!def[b].has(v)) inn.add(v); }); if (inn.size !== LIN[b].size || [...inn].some(v => !LIN[b].has(v))) changed = true; LIN[b] = inn; LOUT[b] = out; } }
    // def–use chains
    const du = [], warn = [];
    g.nodes.forEach(x => { if (!x.reachable) return; for (const v of x.uses || []) { const reach = [...IN[x.id]].map(i => defs[i]).filter(d => d.v === v); reach.forEach(d => { if (d.undef) return; if (!du.some(e => e.from === d.node && e.to === x.id && e.v === v)) du.push({ from: d.node, to: x.id, v }); }); if (reach.some(d => d.undef)) warn.push({ kind: 'uninit', node: x.id, v, line: x.line, msg: reach.every(d => d.undef) ? `'${v}' is used before it is ever given a value` : `'${v}' may be used before it is given a value on some path` }); } });
    g.nodes.forEach(x => { if (!x.reachable || x.kind === 'entry') return; for (const d of x.defs || []) { if (d.weak || g.unit.top) continue; if (!LOUT[x.id].has(d.v) && !(x.uses || []).includes(d.v) || (!LOUT[x.id].has(d.v))) { if (x.kind === 'cond' && x.foreach) continue; warn.push({ kind: 'dead', node: x.id, v: d.v, line: x.line, msg: `value stored in '${d.v}' is never read (dead store)` }); } } });
    g.nodes.forEach(x => { if (!x.reachable && x.kind !== 'exit') warn.push({ kind: 'unreachable', node: x.id, line: x.line, msg: `unreachable code: ${x.label}` }); });
    return { defs, gen, kill, IN, OUT, LIN, LOUT, du, warn, rdRounds, lvRounds, locals: [...locals] };
  }

  /** Basic blocks: maximal straight-line chains of the statement CFG. */
  function basicBlocks(g) {
    const n = g.nodes.length, leader = new Array(n).fill(false);
    g.nodes.forEach(x => { const p = g.pred[x.id]; if (x.kind === 'entry' || x.kind === 'exit' || p.length !== 1 || g.succ[p[0]].length !== 1 || g.nodes[p[0]].kind === 'entry' || g.nodes[p[0]].kind === 'cond') leader[x.id] = true; if (x.kind === 'cond' && p.length === 1) leader[x.id] = leader[x.id] || false; });
    const blockOf = new Array(n).fill(-1), blocks = [];
    const order = rpo(g.succ, g.entry).concat(g.nodes.map(x => x.id).filter(i => !g.nodes[i].reachable));
    for (const s of order) {
      if (blockOf[s] >= 0 || !leader[s]) continue;
      const b = { id: blocks.length, nodes: [s] }; blockOf[s] = b.id; let u = s;
      while (g.succ[u].length === 1 && g.nodes[u].kind !== 'cond' && g.nodes[u].kind !== 'entry') { const v = g.succ[u][0]; if (leader[v] || blockOf[v] >= 0) break; b.nodes.push(v); blockOf[v] = b.id; u = v; }
      blocks.push(b);
    }
    g.nodes.forEach(x => { if (blockOf[x.id] < 0) { const b = { id: blocks.length, nodes: [x.id] }; blockOf[x.id] = b.id; blocks.push(b); } });
    const bedges = [];
    g.edges.forEach(e => { const a = blockOf[e.from], b = blockOf[e.to]; const lastOfA = blocks[a].nodes[blocks[a].nodes.length - 1]; if (e.from !== lastOfA) return; if (!bedges.some(x => x.from === a && x.to === b && x.label === e.label)) bedges.push({ from: a, to: b, label: e.label, back: e.back }); });
    blocks.forEach(b => { b.kind = b.nodes.length === 1 ? g.nodes[b.nodes[0]].kind : 'block'; b.lines = b.nodes.map(i => g.nodes[i].label); b.name = g.nodes[b.nodes[0]].kind === 'entry' ? 'ENTRY' : g.nodes[b.nodes[0]].kind === 'exit' ? 'EXIT' : null; });
    let k = 1; blocks.forEach(b => { if (!b.name) b.name = 'B' + k++; });
    return { blocks, edges: bedges, blockOf };
  }

  /* ============================================================ call graph */
  function callGraph(body, st) {
    const U = units(body), nodes = U.map((u, i) => ({ id: i, name: u.name, short: u.short, ext: false, top: !!u.top, line: u.line })), edges = [];
    const byShort = new Map(); U.forEach((u, i) => { if (!byShort.has(u.short)) byShort.set(u.short, []); byShort.get(u.short).push(i); });
    const ext = new Map();
    U.forEach((u, i) => {
      const cls = u.fn && u.fn.cls;
      const calls = [];
      (function scan(x) { if (!x || typeof x !== 'object') return; if (Array.isArray(x)) { x.forEach(scan); return; } if (x.T === 'Fn' && x !== u.fn) return; if (x.T === 'Call') calls.push(x); if (x.T === 'New') calls.push({ T: 'Call', f: { T: 'Name', id: x.ty }, args: [], isNew: true, line: x.line }); for (const k in x) if (k !== 'line' && x[k] && typeof x[k] === 'object') scan(x[k]); })(u.body);
      for (const c of calls) {
        let target = null; const nm = callName(c.f);
        if (c.f.T === 'Name' && byShort.has(c.f.id)) { const cands = byShort.get(c.f.id); target = cands.find(j => U[j].fn && U[j].fn.cls === cls) ?? cands[0]; }
        else if (c.f.T === 'Mem' && c.f.o.T === 'Name' && ['self', 'this'].includes(c.f.o.id) && byShort.has(c.f.p)) { target = byShort.get(c.f.p).find(j => U[j].fn && U[j].fn.cls === cls) ?? byShort.get(c.f.p)[0]; }
        else if (c.f.T === 'Mem' && byShort.has(c.f.p) && byShort.get(c.f.p).length === 1 && U[byShort.get(c.f.p)[0]].fn && U[byShort.get(c.f.p)[0]].fn.cls) target = byShort.get(c.f.p)[0];
        else if (c.isNew && byShort.has('__init__')) target = null;
        if (target == null) { const key = c.isNew ? `new ${nm}` : nm || '?'; if (!ext.has(key)) { ext.set(key, nodes.length); nodes.push({ id: nodes.length, name: key, short: key, ext: true }); } target = ext.get(key); }
        const e = edges.find(x => x.from === i && x.to === target); if (e) e.count++; else edges.push({ from: i, to: target, count: 1, line: c.line });
      }
    });
    const succ = nodes.map(() => []); edges.forEach(e => succ[e.from].push(e.to));
    const sccs = tarjan(succ).filter(c => c.length > 1 || edges.some(e => e.from === c[0] && e.to === c[0]));
    const rec = new Set(sccs.flat());
    nodes.forEach(n => { n.recursive = rec.has(n.id); n.self = edges.some(e => e.from === n.id && e.to === n.id); });
    return { nodes, edges, sccs };
  }

  /* ============================================================ expression DAG (value numbering) */
  function exprDAG(g, bb, blockId) {
    const B = bb.blocks[blockId]; const stmts = B.nodes.map(i => g.nodes[i]).filter(x => x.stmt || x.expr);
    const nodes = [], key = new Map(), cur = new Map(); const reused = [];
    const leaf = (lab, kind) => { const k = kind + ':' + lab; if (key.has(k)) return key.get(k); const id = nodes.length; nodes.push({ id, op: lab, kind, kids: [], vars: [] }); key.set(k, id); return id; };
    const varNode = v => cur.has(v) ? cur.get(v) : leaf(v + '₀', 'var');
    const commut = new Set(['+', '*', '==', '!=', 'and', 'or', '&', '|', '^']);
    function val(e) {
      switch (e.T) {
        case 'Num': return leaf(e.v, 'const');
        case 'Str': case 'Bool': case 'Null': return leaf(exprStr(e, 'pseudo'), 'const');
        case 'Name': return varNode(e.id);
        case 'Bin': { let a = val(e.l), b = val(e.r); if (commut.has(e.op) && a > b) [a, b] = [b, a]; return op(OPMAP.pseudo[e.op] || e.op, [a, b]); }
        case 'Un': return op(e.op === 'not' ? 'not' : e.op, [val(e.e)]);
        case 'Idx': return op('[ ]', [val(e.o), val(e.i)]);
        case 'Mem': return op('.' + e.p, [val(e.o)]);
        case 'Call': { const id = nodes.length; nodes.push({ id, op: (callName(e.f) || 'call') + '()', kind: 'call', kids: e.args.map(val), vars: [] }); return id; }
        default: { const id = nodes.length; nodes.push({ id, op: exprStr(e, 'pseudo').slice(0, 16), kind: 'other', kids: [], vars: [] }); return id; }
      }
    }
    function op(o, kids) { const k = o + '(' + kids.join(',') + ')'; if (key.has(k)) { reused.push(key.get(k)); return key.get(k); } const id = nodes.length; nodes.push({ id, op: o, kind: 'op', kids, vars: [] }); key.set(k, id); return id; }
    const roots = [];
    for (const x of stmts) {
      const s = x.stmt;
      if (s && s.T === 'Assign' && s.t.T === 'Name') { const v = s.op === '=' ? val(s.v) : op(s.op.slice(0, -1), [varNode(s.t.id), val(s.v)]); nodes.forEach(nd => { nd.vars = nd.vars.filter(w => w !== s.t.id); }); nodes[v].vars.push(s.t.id); cur.set(s.t.id, v); }
      else if (s && s.T === 'Var' && s.init) { const v = val(s.init); nodes.forEach(nd => { nd.vars = nd.vars.filter(w => w !== s.name); }); nodes[v].vars.push(s.name); cur.set(s.name, v); }
      else if (x.kind === 'cond' && x.expr) roots.push(val(x.expr));
      else if (s && s.T === 'Assign') { const v = val(s.v); roots.push(op('store ' + exprStr(s.t, 'pseudo'), [v])); }
      else if (s && (s.T === 'Expr' || s.T === 'Return') && (s.e)) roots.push(val(s.e));
    }
    const edges = []; nodes.forEach(nd => nd.kids.forEach((k, i) => edges.push({ from: nd.id, to: k, label: nd.kids.length > 1 ? (i ? 'r' : 'l') : '' })));
    const esize = e => !e ? 0 : e.T === 'Bin' ? 1 + esize(e.l) + esize(e.r) : e.T === 'Un' ? 1 + esize(e.e) : e.T === 'Idx' ? 1 + esize(e.o) + esize(e.i) : e.T === 'Mem' ? 1 + esize(e.o) : e.T === 'Call' ? 1 + e.args.reduce((a, x) => a + esize(x), 0) : 1;
    const treeSize = stmts.reduce((a, x) => { const st = x.stmt; const e = x.kind === 'cond' ? x.expr : st && st.T === 'Assign' ? st.v : st && st.T === 'Var' ? st.init : st && (st.T === 'Expr' || st.T === 'Return') ? st.e : null; return a + esize(e); }, 0);
    return { nodes, edges, reused: [...new Set(reused)], stmts: stmts.length, treeSize };
  }

  /* ============================================================ three-address code */
  function tac(unit) {
    const code = []; let t = 0, L = 0;
    const tmp = () => 't' + (++t), lab = () => 'L' + (++L);
    const emit = (op, a1, a2, res, text) => code.push({ op, a1, a2, res, text });
    const label = l => code.push({ op: 'label', res: l, text: l + ':' });
    const opn = o => ({ '==': '==', and: '&&', or: '||' })[o] || o;
    function addr(e) {
      switch (e.T) {
        case 'Name': return e.id;
        case 'Num': return e.v;
        case 'Str': return quote(e.v);
        case 'Bool': return e.v ? 'true' : 'false';
        case 'Null': return 'null';
        case 'Mem': { const o = addr(e.o); return `${o}.${e.p}`; }
        case 'Bin': if (e.op === 'and' || e.op === 'or') return boolVal(e); { const a = addr(e.l), b = addr(e.r), r = tmp(); emit(e.op, a, b, r, `${r} = ${a} ${opn(e.op)} ${b}`); return r; }
        case 'Un': if (e.op === 'not') return boolVal(e); { const a = addr(e.e), r = tmp(); emit('neg', a, null, r, `${r} = ${e.op === '-' ? 'minus' : e.op} ${a}`); return r; }
        case 'Idx': { const a = addr(e.o), i = addr(e.i), r = tmp(); emit('[]', a, i, r, `${r} = ${a}[${i}]`); return r; }
        case 'Call': { const A = e.args.map(addr); A.forEach(a => emit('param', a, null, null, `param ${a}`)); const r = tmp(); const f = callName(e.f) || addr(e.f); emit('call', f, A.length, r, `${r} = call ${f}, ${A.length}`); return r; }
        case 'Tern': { const r = tmp(), lt = lab(), lf = lab(), le = lab(); cond(e.c, lt, lf); label(lt); const a = addr(e.a); emit('=', a, null, r, `${r} = ${a}`); emit('goto', null, null, le, `goto ${le}`); label(lf); const b = addr(e.b); emit('=', b, null, r, `${r} = ${b}`); label(le); return r; }
        case 'Upd': { const v = addr(e.e); if (e.pre) { emit(e.op[0], v, '1', v, `${v} = ${v} ${e.op[0]} 1`); return v; } const r = tmp(); emit('=', v, null, r, `${r} = ${v}`); emit(e.op[0], v, '1', v, `${v} = ${v} ${e.op[0]} 1`); return r; }
        case 'Asg': { const v = addr(e.v); assignTo(e.t, v, e.op); return addr(e.t); }
        default: { const r = tmp(), s = exprStr(e, 'py'); emit('=', s, null, r, `${r} = ${s}`); return r; }
      }
    }
    function boolVal(e) { const r = tmp(), lt = lab(), lf = lab(), le = lab(); cond(e, lt, lf); label(lt); emit('=', 'true', null, r, `${r} = true`); emit('goto', null, null, le, `goto ${le}`); label(lf); emit('=', 'false', null, r, `${r} = false`); label(le); return r; }
    function cond(e, lt, lf) {
      if (e.T === 'Bin' && e.op === 'and') { const m = lab(); cond(e.l, m, lf); label(m); cond(e.r, lt, lf); return; }
      if (e.T === 'Bin' && e.op === 'or') { const m = lab(); cond(e.l, lt, m); label(m); cond(e.r, lt, lf); return; }
      if (e.T === 'Un' && e.op === 'not') { cond(e.e, lf, lt); return; }
      if (e.T === 'Bool') { emit('goto', null, null, e.v ? lt : lf, `goto ${e.v ? lt : lf}`); return; }
      if (e.T === 'Bin' && CMP.has(e.op)) { const a = addr(e.l), b = addr(e.r); emit('if', `${a} ${e.op} ${b}`, null, lt, `if ${a} ${e.op} ${b} goto ${lt}`); emit('goto', null, null, lf, `goto ${lf}`); return; }
      const a = addr(e); emit('if', a, null, lt, `if ${a} goto ${lt}`); emit('goto', null, null, lf, `goto ${lf}`);
    }
    function assignTo(target, v, op) {
      if (op && op !== '=' ) { const o = op.slice(0, -1); const cur = addr(target); const r = target.T === 'Name' ? target.id : tmp(); emit(o, cur, v, r, `${r} = ${cur} ${o} ${v}`); if (target.T !== 'Name') assignTo(target, r, '='); return; }
      if (target.T === 'Name') { emit('=', v, null, target.id, `${target.id} = ${v}`); return; }
      if (target.T === 'Idx') { const a = addr(target.o), i = addr(target.i); emit('[]=', i, v, a, `${a}[${i}] = ${v}`); return; }
      if (target.T === 'Mem') { const o = addr(target.o); emit('.=', target.p, v, o, `${o}.${target.p} = ${v}`); return; }
      if (target.T === 'Tuple' || target.T === 'List') { target.items.forEach((x, k) => { const r = tmp(); emit('[]', v, String(k), r, `${r} = ${v}[${k}]`); assignTo(x, r, '='); }); }
    }
    function assignExpr(target, e) {
      if (target.T === 'Name' && e.T === 'Bin' && !['and', 'or'].includes(e.op)) { const a = addr(e.l), b = addr(e.r); emit(e.op, a, b, target.id, `${target.id} = ${a} ${opn(e.op)} ${b}`); return; }
      if (target.T === 'Tuple' && e.T === 'Tuple' && target.items.length === e.items.length) { const vals = e.items.map(x => { const a = addr(x); if (x.T === 'Name') { const r = tmp(); emit('=', a, null, r, `${r} = ${a}`); return r; } return a; }); target.items.forEach((x, k) => assignTo(x, vals[k], '=')); return; }
      assignTo(target, addr(e), '=');
    }
    const loops = [];
    function stmt(s) {
      switch (s.T) {
        case 'Block': s.body.forEach(stmt); return;
        case 'Var': if (s.init) assignExpr({ T: 'Name', id: s.name }, s.init); return;
        case 'Assign': if (s.op === '=') assignExpr(s.t, s.v); else assignTo(s.t, addr(s.v), s.op); return;
        case 'Expr': if (s.e.T === 'Call' && s.e.f.T === 'Name' && s.e.f.id === 'swap') { const [a, b] = s.e.args; const r = tmp(); const av = addr(a); emit('=', av, null, r, `${r} = ${av}`); assignTo(a, addr(b), '='); assignTo(b, r, '='); return; } if (s.e.T === 'Call') { const A = s.e.args.map(addr); A.forEach(a => emit('param', a, null, null, `param ${a}`)); const f = callName(s.e.f) || addr(s.e.f); emit('call', f, A.length, null, `call ${f}, ${A.length}`); return; } addr(s.e); return;
        case 'Return': { if (s.e) { const a = addr(s.e); emit('return', a, null, null, `return ${a}`); } else emit('return', null, null, null, 'return'); return; }
        case 'Throw': { const a = s.e ? addr(s.e) : ''; emit('throw', a, null, null, `throw ${a}`.trim()); return; }
        case 'Break': { const l = loops[loops.length - 1]; if (l) emit('goto', null, null, l.brk, `goto ${l.brk}`); return; }
        case 'Continue': { const l = [...loops].reverse().find(x => x.cont); if (l) emit('goto', null, null, l.cont, `goto ${l.cont}`); return; }
        case 'If': { const lt = lab(), lf = lab(), le = s.els && s.els.length ? lab() : lf; cond(s.c, lt, lf); label(lt); s.then.forEach(stmt); if (s.els && s.els.length) { emit('goto', null, null, le, `goto ${le}`); label(lf); s.els.forEach(stmt); } label(le); return; }
        case 'While': { const lc = lab(), lb = lab(), le = lab(); label(lc); cond(s.c, lb, le); label(lb); loops.push({ brk: le, cont: lc }); s.body.forEach(stmt); loops.pop(); emit('goto', null, null, lc, `goto ${lc}`); label(le); return; }
        case 'DoWhile': case 'Repeat': { const lb = lab(), lc = lab(), le = lab(); label(lb); loops.push({ brk: le, cont: lc }); s.body.forEach(stmt); loops.pop(); label(lc); if (s.T === 'Repeat') cond(s.c, le, lb); else cond(s.c, lb, le); label(le); return; }
        case 'For': { s.init.forEach(stmt); const lc = lab(), lb = lab(), lu = lab(), le = lab(); label(lc); cond(s.c, lb, le); label(lb); loops.push({ brk: le, cont: lu }); s.body.forEach(stmt); loops.pop(); label(lu); s.upd.forEach(stmt); emit('goto', null, null, lc, `goto ${lc}`); label(le); return; }
        case 'ForRange': { const a = addr(s.a); emit('=', a, null, s.v, `${s.v} = ${a}`); const lc = lab(), lb = lab(), lu = lab(), le = lab(); label(lc); const cmp = s.down ? (s.incl ? '>=' : '>') : (s.incl ? '<=' : '<'); cond({ T: 'Bin', op: cmp, l: { T: 'Name', id: s.v }, r: s.b }, lb, le); label(lb); loops.push({ brk: le, cont: lu }); s.body.forEach(stmt); loops.pop(); label(lu); const st = s.step ? addr(s.step) : '1'; emit(s.down && !s.step ? '-' : '+', s.v, st, s.v, `${s.v} = ${s.v} ${s.down && !s.step ? '-' : '+'} ${st}`); emit('goto', null, null, lc, `goto ${lc}`); label(le); return; }
        case 'ForEach': { const it = addr(s.it), k = tmp(), n = tmp(); emit('=', '0', null, k, `${k} = 0`); emit('len', it, null, n, `${n} = len ${it}`); const lc = lab(), lb = lab(), lu = lab(), le = lab(); label(lc); emit('if', `${k} >= ${n}`, null, le, `if ${k} >= ${n} goto ${le}`); label(lb); const x = tmp(); emit('[]', it, k, x, `${x} = ${it}[${k}]`); assignTo(s.v, x, '='); loops.push({ brk: le, cont: lu }); s.body.forEach(stmt); loops.pop(); label(lu); emit('+', k, '1', k, `${k} = ${k} + 1`); emit('goto', null, null, lc, `goto ${lc}`); label(le); return; }
        case 'Switch': { const d = addr(s.d), le = lab(); const labs = s.cases.map(() => lab()); s.cases.forEach((c, i) => { if (c.test) { const v = addr(c.test); emit('if', `${d} == ${v}`, null, labs[i], `if ${d} == ${v} goto ${labs[i]}`); } }); const di = s.cases.findIndex(c => !c.test); emit('goto', null, null, di >= 0 ? labs[di] : le, `goto ${di >= 0 ? labs[di] : le}`); loops.push({ brk: le, cont: (loops[loops.length - 1] || {}).cont }); s.cases.forEach((c, i) => { label(labs[i]); c.body.forEach(stmt); if (s.arrow) emit('goto', null, null, le, `goto ${le}`); }); loops.pop(); label(le); return; }
        case 'Try': s.body.forEach(stmt); (s.fin || []).forEach(stmt); return;
      }
    }
    unit.body.forEach(stmt);
    if (!code.length || code[code.length - 1].op !== 'return') emit('return', null, null, null, 'return');
    // peephole: drop "goto L" right before "L:", then unused labels
    for (let k = code.length - 1; k > 0; k--) if (code[k].op === 'goto' && ['return', 'goto', 'throw'].includes(code[k - 1].op)) code.splice(k, 1);
    for (let k = code.length - 2; k >= 0; k--) if (code[k].op === 'goto' && code[k + 1].op === 'label' && code[k + 1].res === code[k].res) code.splice(k, 1);
    const used = new Set(code.filter(c => c.op === 'goto' || c.op === 'if').map(c => c.res));
    const out = code.filter(c => c.op !== 'label' || used.has(c.res));
    // merge consecutive labels: keep as is (rare) — number the instructions
    let k = 0; out.forEach(c => { if (c.op !== 'label') c.n = k++; });
    return { code: out, temps: t, labels: used.size, count: k };
  }

  /* ============================================================ metrics */
  function metrics(parsed, unitsInfo) {
    const T = parsed.tokens.filter(t => !['nl', 'indent', 'dedent', 'eof'].includes(t.t));
    const KW = new Set(['if', 'else', 'elif', 'while', 'for', 'do', 'return', 'break', 'continue', 'switch', 'case', 'default', 'try', 'catch', 'except', 'finally', 'throw', 'raise', 'def', 'function', 'class', 'new', 'in', 'and', 'or', 'not', 'then', 'to', 'downto', 'repeat', 'until', 'each', 'end', 'step', 'let', 'const', 'var', 'int', 'void', 'float', 'double', 'char', 'boolean', 'bool', 'static', 'public', 'private', 'func', 'fn', 'lambda', 'with', 'import', 'from', 'print', 'IF', 'THEN', 'ELSE', 'WHILE', 'FOR', 'DO', 'RETURN', 'END', 'TO', 'REPEAT', 'UNTIL']);
    const ops = new Map(), opnds = new Map(); const inc = (m, k) => m.set(k, (m.get(k) || 0) + 1);
    T.forEach(t => { if (t.t === 'op' && !')]}'.includes(t.v)) inc(ops, t.v); else if (t.t === 'id' && KW.has(t.v)) inc(ops, t.v); else if (t.t !== 'op') inc(opnds, t.v); });
    const n1 = ops.size, n2 = opnds.size, N1 = [...ops.values()].reduce((a, b) => a + b, 0), N2 = [...opnds.values()].reduce((a, b) => a + b, 0);
    const n = n1 + n2, Nn = N1 + N2, V = Nn * Math.log2(Math.max(2, n)), Dd = n2 ? (n1 / 2) * (N2 / n2) : 0;
    let maxDepth = 0, stmts = 0; (function depth(list, d) { for (const s of list || []) { if (!s) continue; stmts++; maxDepth = Math.max(maxDepth, d); for (const k of ['then', 'els', 'body', 'orelse', 'fin']) if (Array.isArray(s[k])) depth(s[k], ['Fn', 'Class'].includes(s.T) ? 0 : d + 1); if (s.cases) s.cases.forEach(c => depth(c.body, d + 1)); if (s.handlers) s.handlers.forEach(h => depth(h.body, d + 1)); if (s.members) depth(s.members, 0); } })(parsed.body, 0);
    return { tokens: T.length, n1, n2, N1, N2, vocabulary: n, length: Nn, volume: V, difficulty: Dd, effort: V * Dd, maxDepth, stmts, units: unitsInfo };
  }

  /* ============================================================ one-shot analysis */
  function analyze(src, lang, st) {
    const parsed = CL.parse(src, lang);
    st = st || 'pseudo';
    const U = units(parsed.body).map(u => {
      const g = buildCFG(u, st), ca = controlAnalysis(g), df = dataFlow(g), bb = basicBlocks(g);
      return { unit: u, cfg: g, ctrl: ca, flow: df, bb };
    });
    const cg = callGraph(parsed.body, st);
    const m = metrics(parsed, U.map(x => ({ name: x.unit.name, cc: x.ctrl.cyclomatic, nodes: x.ctrl.N, edges: x.ctrl.E, blocks: x.bb.blocks.length, loops: x.ctrl.loops.length })));
    return { parsed, units: U, callGraph: cg, metrics: m, lang: parsed.lang };
  }

  Object.assign(CL, { exprStr, stmtLabel, toLang, astTree, parseTree, GRAMMAR, allExprs, units, buildCFG, controlAnalysis, dataFlow, basicBlocks, callGraph, exprDAG, tac, metrics, analyze, dominators, tarjan, canonicalFor, usesOf, rpo });
})();
