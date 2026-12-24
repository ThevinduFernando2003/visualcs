/* VisualCS Code Lab views: turn analysis results into SVG graphs and HTML panels. */
(function () {
  const root = typeof window !== 'undefined' ? window : globalThis;
  const VCS = root.VCS = root.VCS || {};
  const CL = VCS.codelab = VCS.codelab || {};
  const D = () => CL.draw, esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const cut = (s, n) => { s = String(s); return [...s].length > n ? [...s].slice(0, n - 1).join('') + '…' : s; };
  const MAXL = 34;

  const KIND = {
    entry: { shape: 'stadium', color: 'green' }, exit: { shape: 'stadium', color: 'red' },
    cond: { shape: 'hex', color: 'amber' }, stmt: { shape: 'rect', color: 'blue' }, io: { shape: 'para', color: 'teal' },
    return: { shape: 'rect', color: 'purple' }, throw: { shape: 'rect', color: 'red' }, jump: { shape: 'rect', color: 'slate' }, decl: { shape: 'rect', color: 'slate', dash: '4 3' },
  };
  const edgeColor = l => l === 'T' ? 'green' : l === 'F' ? 'red' : l === 'throw' ? 'red' : l === 'catch' ? 'pink' : l ? 'purple' : 'muted';

  function cfgNode(n, mode, extra) {
    const K = KIND[n.kind] || KIND.stmt;
    const shape = mode === 'flow' ? (n.kind === 'cond' ? 'diamond' : n.kind === 'io' ? 'para' : n.kind === 'entry' || n.kind === 'exit' ? 'stadium' : 'rect') : K.shape;
    const label = mode === 'flow' && n.kind === 'cond' ? cut(n.label, 26) + (n.label.endsWith('?') ? '' : '?') : cut(n.label, MAXL);
    const lines = mode === 'flow' && n.kind === 'entry' ? ['Start', cut(n.label, 26)] : mode === 'flow' && n.kind === 'exit' ? ['Stop'] : [label];
    return Object.assign({ id: String(n.id), lines, shape, color: n.reachable === false ? 'slate' : K.color, dash: n.reachable === false ? '4 3' : K.dash, dim: n.reachable === false, line: n.line, title: `${n.label}${n.line ? `  (line ${n.line})` : ''}` }, extra || {});
  }
  const fwd = g => g.edges.filter(e => !e.back);

  function cfg(U, mode) {
    const g = U.cfg, flow = mode === 'flow';
    const nodes = g.nodes.map(n => cfgNode(n, mode, { badge: flow ? null : String(n.id) }));
    let lane = 0;
    const edges = g.edges.map(e => {
      let label = e.label; if (flow && label === 'T') label = 'yes'; if (flow && label === 'F') label = 'no';
      return { from: String(e.from), to: String(e.to), label, color: e.back ? 'amber' : edgeColor(e.label), dash: e.label === 'throw' ? '5 4' : null, back: e.back, lane: e.back ? lane++ : 0 };
    });
    return D().graph({ nodes, edges, roots: [String(g.entry)], title: flow ? 'Flowchart' : 'Control-flow graph' });
  }

  function blocks(U) {
    const g = U.cfg, B = U.bb;
    const nodes = B.blocks.map(b => {
      const only = b.nodes.length === 1 ? g.nodes[b.nodes[0]] : null;
      if (only && (only.kind === 'entry' || only.kind === 'exit')) return { id: 'b' + b.id, lines: [b.name], shape: 'stadium', color: only.kind === 'entry' ? 'green' : 'red', mono: false };
      const dim = b.nodes.every(i => g.nodes[i].reachable === false);
      const last = g.nodes[b.nodes[b.nodes.length - 1]];
      return { id: 'b' + b.id, lines: [b.name].concat(b.nodes.map(i => cut(g.nodes[i].kind === 'cond' ? 'if ' + g.nodes[i].label : g.nodes[i].label, MAXL))), shape: 'block', color: dim ? 'slate' : last.kind === 'cond' ? 'amber' : 'blue', boldFirst: true, dim, line: g.nodes[b.nodes[0]].line, title: `${b.name}: ${b.nodes.length} statement(s)`, size: null };
    });
    nodes.forEach(n => { if (n.shape === 'block') { const s = D().sizeOf(Object.assign({}, n, { shape: 'rect' })); n.size = { w: s.w + 8, h: (n.lines.length) * 16 + 18 }; } });
    let lane = 0;
    const edges = B.edges.map(e => ({ from: 'b' + e.from, to: 'b' + e.to, label: e.label, color: e.back ? 'amber' : edgeColor(e.label), back: e.back, lane: e.back ? lane++ : 0 }));
    return D().graph({ nodes, edges, roots: ['b' + B.blockOf[g.entry]], title: 'Basic-block CFG' });
  }

  function domTree(U, post) {
    const g = U.cfg, idom = post ? U.ctrl.ipdom : U.ctrl.idom, rootId = post ? g.exit : g.entry;
    const keep = g.nodes.filter(n => idom[n.id] != null);
    const nodes = keep.map(n => cfgNode(n, 'cfg', { badge: String(n.id), title: `${n.label}\n${post ? 'immediate post-dominator' : 'immediate dominator'}: ${n.id === rootId ? '—' : idom[n.id]}${post ? '' : `\ndominance frontier: {${U.ctrl.DF[n.id].join(', ')}}`}` }));
    const edges = keep.filter(n => n.id !== rootId).map(n => ({ from: String(idom[n.id]), to: String(n.id), color: post ? 'purple' : 'blue' }));
    return D().graph({ nodes, edges, roots: [String(rootId)], title: post ? 'Post-dominator tree' : 'Dominator tree' });
  }

  function cdg(U) {
    const g = U.cfg, cd = U.ctrl.cd.filter(e => e.to !== g.exit);
    const used = new Set([g.entry]); cd.forEach(e => { used.add(e.from); used.add(e.to); });
    const nodes = g.nodes.filter(n => used.has(n.id) && n.reachable).map(n => cfgNode(n, 'cfg', { badge: String(n.id) }));
    const ok = new Set(nodes.map(n => +n.id));
    const edges = cd.filter(e => ok.has(e.from) && ok.has(e.to)).map(e => ({ from: String(e.from), to: String(e.to), label: e.from === g.entry ? '' : e.label, color: e.from === e.to ? 'amber' : edgeColor(e.label) }));
    return D().graph({ nodes, edges, roots: [String(g.entry)], title: 'Control dependence graph' });
  }

  function ddg(U, withControl) {
    const g = U.cfg, F = U.flow;
    const nodes = g.nodes.filter(n => n.reachable && n.kind !== 'exit').map(n => cfgNode(n, 'cfg', { badge: String(n.id), title: `${n.label}\ndefines: ${(n.defs || []).map(d => d.v + (d.weak ? ' (part)' : '')).join(', ') || '—'}\nuses: ${(n.uses || []).join(', ') || '—'}` }));
    const ok = new Set(nodes.map(n => +n.id));
    const layoutEdges = fwd(g).filter(e => ok.has(e.from) && ok.has(e.to)).map(e => ({ from: String(e.from), to: String(e.to) }));
    const edges = [];
    if (withControl) U.ctrl.cd.filter(e => ok.has(e.from) && ok.has(e.to) && e.from !== e.to).forEach(e => edges.push({ from: String(e.from), to: String(e.to), label: e.from === g.entry ? '' : e.label, color: edgeColor(e.label), arc: 'left', bulge: 18 }));
    else layoutEdges.forEach(e => edges.push(Object.assign({ color: 'muted', opacity: 0.22, width: 1.2 }, e)));
    const pairs = new Map(); F.du.filter(e => ok.has(e.from) && ok.has(e.to)).forEach(e => { const k = e.from + '>' + e.to; if (!pairs.has(k)) pairs.set(k, { from: e.from, to: e.to, vs: [] }); pairs.get(k).vs.push(e.v); });
    pairs.forEach(p => edges.push({ from: String(p.from), to: String(p.to), label: p.vs.join(','), color: 'blue', dash: '5 3', arc: 'right', bulge: 14 }));
    return D().graph({ nodes, edges, layoutEdges, roots: [String(g.entry)], title: withControl ? 'Program dependence graph' : 'Data dependence (def–use) graph' });
  }

  function calls(A) {
    const C = A.callGraph;
    const nodes = C.nodes.map(n => ({ id: 'f' + n.id, lines: [cut(n.ext ? n.name : n.name + '()', 30)], shape: n.top ? 'stadium' : n.ext ? 'rect' : 'rect', color: n.ext ? 'slate' : n.top ? 'green' : n.recursive ? 'pink' : 'blue', dash: n.ext ? '4 3' : null, badge: n.recursive ? '↻' : null, line: n.line, title: n.ext ? `${n.name}: not defined in this program (library or built-in)` : `${n.name}${n.recursive ? ' — recursive' : ''}` }));
    const edges = C.edges.map(e => ({ from: 'f' + e.from, to: 'f' + e.to, label: e.count > 1 ? '×' + e.count : '', color: C.nodes[e.to].ext ? 'muted' : 'blue', dash: C.nodes[e.to].ext ? '4 3' : null }));
    const roots = C.nodes.filter(n => n.top).map(n => 'f' + n.id);
    return D().graph({ nodes, edges, roots, title: 'Call graph' });
  }

  function astStyle(t) {
    const v = t.v ? [cut(t.v, 22)] : [];
    if (t.kind === 'group') return { lines: [t.k], color: 'slate', dash: '3 3', shape: 'rect', mono: false };
    if (t.k === 'Function' || t.k === 'Class' || t.k === 'Struct') return { lines: [t.k].concat(v), color: 'purple', boldFirst: true, mono: false };
    if (t.k === 'Program') return { lines: ['Program'], color: 'green', shape: 'stadium', mono: false, boldFirst: true };
    if (t.k === 'Error') return { lines: [t.k].concat(v), color: 'red', boldFirst: true };
    if (t.kind === 'stmt') return { lines: [t.k].concat(v), color: 'blue', boldFirst: true, mono: false };
    if (t.kind === 'leaf') return { lines: v.length ? v : [t.k], color: 'green', shape: 'rect', rx: 12 };
    return { lines: [t.k].concat(v), color: 'amber', boldFirst: true, rx: 12 };
  }
  function ast(parsed, sub) { const T = sub ? { k: 'Program', v: '', kind: 'stmt', kids: CL.astTree(sub).kids } : CL.astTree(parsed.body); return D().tree(T, { style: astStyle, title: 'Abstract syntax tree' }); }
  function parseTreeView(e, st) { const P = CL.parseTree(e, st); const r = D().tree(P.tree, { style: t => t.kind === 'term' ? { lines: [t.k], color: t.tk === 'op' || t.tk === 'p' ? 'red' : 'green', rx: 4 } : { lines: [t.k], color: 'amber', shape: 'circle', mono: false, boldFirst: true }, levelSep: 30, gap: 10, title: 'Parse tree' }); r.start = P.start; r.yield = P.yield; return r; }

  function dag(U, blockId) {
    const B = U.bb.blocks; if (blockId == null) blockId = B.reduce((a, b) => (b.nodes.length > B[a].nodes.length ? b.id : a), 0);
    const R = CL.exprDAG(U.cfg, U.bb, blockId);
    if (!R.nodes.length) return { svg: '<p class="muted">This block has no expressions to share.</p>', info: R, blockId };
    const nodes = R.nodes.map(n => ({ id: 'd' + n.id, lines: [n.op].concat(n.vars.length ? ['= ' + n.vars.join(', ')] : []), shape: n.kind === 'op' ? 'circle' : 'rect', color: n.kind === 'var' ? 'green' : n.kind === 'const' ? 'slate' : n.kind === 'call' ? 'pink' : 'amber', badge: R.reused.includes(n.id) ? '♻' : null, title: R.reused.includes(n.id) ? 'common subexpression: computed once, used again' : n.op }));
    const edges = R.edges.map(e => ({ from: 'd' + e.from, to: 'd' + e.to, label: e.label, color: 'muted' }));
    const r = D().graph({ nodes, edges, title: 'Expression DAG', rankSep: 34 }); r.info = R; r.blockId = blockId; return r;
  }

  /* -------------------------------------------------------------- HTML panels */
  const KW = new Set('if else elif while for do return break continue switch case default try catch except finally throw raise def function class new in and or not then to downto repeat until each end step let const var int void float double char boolean bool long short static public private protected func fn lambda with import from print is pass yield async await algorithm procedure begin of struct interface enum match when loop true false null none nil self this'.split(' '));
  function tokens(parsed) {
    const kind = t => t.t === 'id' ? (KW.has(t.v.toLowerCase()) ? 'kw' : 'id') : t.t;
    const counts = {};
    const chips = parsed.tokens.filter(t => t.t !== 'eof').map(t => { const k = kind(t); counts[k] = (counts[k] || 0) + 1; const v = t.t === 'nl' ? '⏎' : t.t === 'indent' ? '→ INDENT' : t.t === 'dedent' ? '← DEDENT' : t.t === 'str' ? CL.draw.esc('"' + cut(t.v, 24) + '"') : esc(t.v); return `<span class="cl-tok cl-${k}" data-line="${t.line}" title="${k} · line ${t.line}">${v}</span>${t.t === 'nl' ? '<br>' : ''}`; }).join('');
    const names = { kw: 'keyword', id: 'identifier', num: 'number', str: 'string', op: 'operator / punctuation', nl: 'newline', indent: 'indent', dedent: 'dedent' };
    const legend = Object.entries(counts).map(([k, n]) => `<span class="cl-tok cl-${k}">${names[k] || k}: ${n}</span>`).join(' ');
    return `<div class="cl-legend">${legend}</div><div class="cl-tokens">${chips}</div>`;
  }
  function tacView(U) {
    const T = CL.tac(U.unit);
    const rows = T.code.map(c => c.op === 'label' ? `<div class="cl-tac-l">${esc(c.text)}</div>` : `<div class="cl-tac-i"><span class="cl-tac-n">${c.n}</span>${esc(c.text)}</div>`).join('');
    const quads = T.code.filter(c => c.op !== 'label').map(c => `<tr><td>${c.n}</td><td>${esc(c.op)}</td><td>${esc(c.a1 == null ? '' : c.a1)}</td><td>${esc(c.a2 == null ? '' : c.a2)}</td><td>${esc(c.res == null ? '' : c.res)}</td></tr>`).join('');
    return { html: `<div class="cl-split"><div class="cl-tac">${rows}</div><div class="cl-quads"><table class="cl-table"><thead><tr><th>#</th><th>op</th><th>arg1</th><th>arg2</th><th>result</th></tr></thead><tbody>${quads}</tbody></table></div></div>`, info: T };
  }
  function flowTable(U) {
    const g = U.cfg, F = U.flow, dname = i => { const d = F.defs[i]; return d.undef ? `${d.v}?` : `${d.v}@${d.node}`; };
    const set = s => [...s].sort((a, b) => a - b).map(dname).join(', ') || '∅';
    const vs = s => [...s].sort().join(', ') || '∅';
    const rows = g.nodes.filter(n => n.reachable).map(n => `<tr data-line="${n.line || ''}"><td><b>${n.id}</b></td><td class="m">${esc(cut(n.label, 30))}</td><td>${esc((n.defs || []).map(d => d.v).join(', ') || '—')}</td><td>${esc((n.uses || []).join(', ') || '—')}</td><td>${esc(set(F.gen[n.id]))}</td><td>${esc(set(F.kill[n.id]))}</td><td>${esc(set(F.IN[n.id]))}</td><td>${esc(set(F.OUT[n.id]))}</td><td>${esc(vs(F.LIN[n.id]))}</td><td>${esc(vs(F.LOUT[n.id]))}</td></tr>`).join('');
    return `<p class="muted">Definitions are written <code>var@node</code>; <code>x?</code> is the "no value yet" definition at entry. Reaching definitions converged in ${F.rdRounds} passes, liveness in ${F.lvRounds}.</p><div class="cl-scroll"><table class="cl-table"><thead><tr><th>node</th><th>statement</th><th>def</th><th>use</th><th>gen</th><th>kill</th><th>RD in</th><th>RD out</th><th>live in</th><th>live out</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  }
  function metricsView(A) {
    const M = A.metrics, f = x => Number.isInteger(x) ? x : x.toFixed(1);
    const risk = cc => cc <= 10 ? ['simple', 'ok'] : cc <= 20 ? ['moderate', 'warn'] : cc <= 50 ? ['complex', 'bad'] : ['untestable', 'bad'];
    const rows = M.units.map(u => { const [r, c] = risk(u.cc); return `<tr><td class="m">${esc(u.name)}</td><td>${u.nodes}</td><td>${u.edges}</td><td><b>${u.cc}</b></td><td><span class="cl-pill ${c}">${r}</span></td><td>${u.blocks}</td><td>${u.loops}</td></tr>`; }).join('');
    const H = [['distinct operators n₁', M.n1], ['distinct operands n₂', M.n2], ['total operators N₁', M.N1], ['total operands N₂', M.N2], ['vocabulary n = n₁ + n₂', M.vocabulary], ['length N = N₁ + N₂', M.length], ['volume V = N log₂ n', f(M.volume)], ['difficulty D = (n₁/2)(N₂/n₂)', f(M.difficulty)], ['effort E = D × V', f(M.effort)]];
    return `<div class="cl-split"><div><h4>Per routine</h4><table class="cl-table"><thead><tr><th>routine</th><th>N</th><th>E</th><th>V(G)</th><th>risk</th><th>blocks</th><th>loops</th></tr></thead><tbody>${rows}</tbody></table><p class="muted">V(G) = E − N + 2P on the statement CFG. 1–10 is simple, 11–20 moderate, 21–50 complex, over 50 untestable.</p></div><div><h4>Halstead measures (from ${M.tokens} tokens)</h4><table class="cl-table"><tbody>${H.map(([k, v]) => `<tr><td>${k}</td><td><b>${v}</b></td></tr>`).join('')}</tbody></table><p class="muted">${M.stmts} statements, deepest nesting ${M.maxDepth}.</p></div></div>`;
  }

  CL.views = { cfg, blocks, domTree, cdg, ddg, calls, ast, parseTree: parseTreeView, dag, tokens, tac: tacView, flowTable, metrics: metricsView, cut };
})();
