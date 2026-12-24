/* VisualCS simulation — program analysis: pick one of three programs and walk through its tokens, parse tree, AST, CFG, flowchart, basic blocks, dominator tree, control dependence, def–use graph, call graph, expression DAG, three-address code and pseudocode, all drawn live by VCS.codelab */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('program-analysis-graphs', function (kit) {
    const CL = VCS.codelab, V = CL.views, P = VCS.pag;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const box = kit.h('div', { class: 'cl-stage', style: 'min-height:440px;max-height:none;overflow:auto;display:flex;align-items:flex-start;justify-content:center;padding:.6rem' }); kit.stage.appendChild(box);
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const PROGS = [
      { id: 'bs', name: 'Binary search (Python)', code: P.BS, lang: 'py' },
      { id: 'is', name: 'Insertion sort (pseudocode)', code: 'INSERTION-SORT(A, n)\n    for i = 2 to n\n        key = A[i]\n        j = i - 1\n        while j > 0 and A[j] > key\n            A[j + 1] = A[j]\n            j = j - 1\n        A[j + 1] = key', lang: 'pseudo' },
      { id: 'bug', name: 'Buggy C routine', code: P.BUGS, lang: 'c' },
    ];
    let prog = 0;
    function build() {
      const p = PROGS[prog], A = CL.analyze(p.code, p.lang), U = A.units[0], c = U.ctrl, F = U.flow;
      const ex = CL.allExprs(A.parsed.body).find(x => x.e.T === 'Bin' && (x.e.l.T === 'Bin' || x.e.r.T === 'Bin')) || CL.allExprs(A.parsed.body)[0];
      const T = CL.tac(U.unit), blocks = U.bb.blocks.filter(b => b.name !== 'ENTRY' && b.name !== 'EXIT').length;
      const f = [];
      f.push({ s: 0, view: 'code', A, p, t: `${p.name}: ${p.code.split('\n').length} lines of source`, x: 'The starting point: plain characters. Nothing has been checked yet.' });
      f.push({ s: 0, view: 'tokens', A, p, t: `Lexer: ${A.parsed.tokens.length - 1} tokens (${A.lang === 'c' ? 'braces and semicolons' : 'INDENT, DEDENT and newline tokens'} mark the blocks)`, x: 'Comments and spaces are dropped; each token has a kind and a line number.' });
      if (ex) f.push({ s: 0, view: 'parse', A, p, ex, t: `Parse tree of ${CL.exprStr(ex.e)} (line ${ex.line}): every grammar rule used`, x: 'Operators that bind tighter appear lower in the tree. The leaves, read left to right, give back the expression.' });
      f.push({ s: 1, view: 'ast', A, p, t: 'Abstract syntax tree: statements (blue), expressions (orange) and leaves (green)', x: 'Brackets, keywords and separators are gone. Python, C and pseudocode all produce these same node kinds.' });
      f.push({ s: 2, view: 'cfg', A, p, U, t: `Control-flow graph: N = ${c.N}, E = ${c.E} → V(G) = ${c.E} − ${c.N} + ${2 * c.P} = ${c.cyclomatic}`, x: `${c.decisions} binary decisions + 1 = ${c.decisions + 1}. Orange edges are back edges; T and F label the branches.${F.warn.some(w => w.kind === 'unreachable') ? ' The grey dashed node has no path from the entry: unreachable code.' : ''}` });
      f.push({ s: 2, view: 'flow', A, p, U, t: 'The same graph as a flowchart: diamonds decide, parallelograms do input and output', x: 'A flowchart is a CFG with conventional shapes.' });
      f.push({ s: 2, view: 'bb', A, p, U, t: `Basic blocks: ${blocks} blocks plus ENTRY and EXIT`, x: 'A new block starts at every jump target and after every decision.' });
      f.push({ s: 3, view: 'dom', A, p, U, t: `Dominator tree in ${c.rounds} iterations; back edges ${c.loops.flatMap(l => l.latches.map(x => `${x}→${l.header}`)).join(', ') || 'none'}`, x: c.loops.length ? `Each back edge enters a node that dominates its source. Natural loops: ${c.loops.map(l => `header ${l.header} {${l.body.join(', ')}}`).join('; ')}.` : 'No back edges, so no loops.' });
      f.push({ s: 3, view: 'cdg', A, p, U, t: `Control dependence: ${c.cd.filter(e => e.to !== U.cfg.exit).length} edges from decisions to the statements they control`, x: 'Statements that always run hang directly under the entry. Computed from the post-dominator tree.' });
      f.push({ s: 4, view: 'ddg', A, p, U, t: `Def–use chains: ${F.du.length} (blue dashed, labelled with the variable)`, x: F.warn.length ? `Warnings: ${F.warn.map(w => `line ${w.line}: ${w.msg}`).join('; ')}.` : 'Reaching definitions and liveness find no uninitialised uses and no dead stores.' });
      f.push({ s: 5, view: 'calls', A, p, t: `Call graph: ${A.callGraph.nodes.length} node${A.callGraph.nodes.length === 1 ? '' : 's'}, ${A.callGraph.edges.length} call edge${A.callGraph.edges.length === 1 ? '' : 's'}`, x: 'Dashed nodes are library calls. A cycle would mean recursion.' });
      const B = CL.analyze(P.CSE, 'c'), BU = B.units[0], big = BU.bb.blocks.reduce((a, b) => b.nodes.length > a.nodes.length ? b : a), D = CL.exprDAG(BU.cfg, BU.bb, big.id);
      f.push({ s: 5, view: 'dag', U: BU, blk: big.id, t: `Expression DAG of area(): ${D.nodes.length} nodes instead of ${D.treeSize}; ${D.reused.length} shared subexpressions (♻)`, x: 'a + b and (a + b) * c are computed once. After a = x * y, the next a + b is a new value.' });
      f.push({ s: 5, view: 'tac', A, p, U, T, t: `Three-address code: ${T.count} instructions, ${T.temps} temporaries, ${T.labels} labels`, x: 'Each instruction has at most one operator; loops and ifs become labels and conditional jumps.' });
      f.push({ s: 5, view: 'pseudo', A, p, t: `Printed back from the AST as ${p.lang === 'pseudo' ? 'Python' : 'pseudocode'}`, x: 'The AST is language-neutral, so any front end can feed any printer.', end: true });
      return f;
    }
    function fitSvg(r) { const W = Math.max(320, box.clientWidth - 24 || 960), k = Math.min(1, W / r.w, 520 / r.h); return r.svg.replace('<svg ', `<svg style="width:${Math.round(r.w * k)}px;height:${Math.round(r.h * k)}px" `); }
    function render(i, fr) {
      let html = '', pills = [];
      const esc = CL.draw.esc;
      switch (fr.view) {
        case 'code': html = `<pre class="cl-code" style="font-size:14px">${fr.p.code.split('\n').map((l, k) => `<span style="color:var(--faint)">${String(k + 1).padStart(2)}  </span>${esc(l)}`).join('\n')}</pre>`; pills = ['SOURCE', fr.p.name, fr.A.lang]; break;
        case 'tokens': html = `<div style="max-width:960px">${V.tokens(fr.A.parsed)}</div>`; pills = ['LEXER', `${fr.A.parsed.tokens.length - 1} tokens`, 'kinds coloured']; break;
        case 'parse': { const r = V.parseTree(fr.ex.e); html = fitSvg(r); pills = ['PARSE TREE', `start ${r.start}`, `${r.count} nodes`]; break; }
        case 'ast': { const r = V.ast(fr.A.parsed); html = fitSvg(r); pills = ['AST', `${r.count} nodes`, `depth ${r.depth - 1}`]; break; }
        case 'cfg': case 'flow': { const r = V.cfg(fr.U, fr.view); html = fitSvg(r); pills = [fr.view === 'cfg' ? 'CFG' : 'FLOWCHART', `V(G) = ${fr.U.ctrl.cyclomatic}`, `${fr.U.ctrl.loops.length} loop${fr.U.ctrl.loops.length === 1 ? '' : 's'}`]; break; }
        case 'bb': { const r = V.blocks(fr.U); html = fitSvg(r); pills = ['BASIC BLOCKS', `${fr.U.bb.blocks.length} incl. entry/exit`, `${fr.U.bb.edges.length} edges`]; break; }
        case 'dom': { const r = V.domTree(fr.U); html = fitSvg(r); pills = ['DOMINATOR TREE', 'parent = idom', `${fr.U.ctrl.loops.length} natural loop${fr.U.ctrl.loops.length === 1 ? '' : 's'}`]; break; }
        case 'cdg': { const r = V.cdg(fr.U); html = fitSvg(r); pills = ['CONTROL DEPENDENCE', 'from post-dominators', 'T / F labels']; break; }
        case 'ddg': { const r = V.ddg(fr.U); html = fitSvg(r); pills = ['DATA DEPENDENCE', `${fr.U.flow.du.length} def–use chains`, `${fr.U.flow.warn.length} warning${fr.U.flow.warn.length === 1 ? '' : 's'}`]; break; }
        case 'calls': { const r = V.calls(fr.A); html = fitSvg(r); pills = ['CALL GRAPH', `${fr.A.callGraph.edges.length} edges`, fr.A.callGraph.sccs.length ? 'recursion' : 'no recursion']; break; }
        case 'dag': { const r = V.dag(fr.U, fr.blk); html = fitSvg(r); pills = ['DAG', 'value numbering', `${r.info.reused.length} shared`]; break; }
        case 'tac': { const r = V.tac(fr.U); html = `<div style="width:100%;max-width:960px;font-size:13px">${r.html}</div>`; pills = ['THREE-ADDRESS CODE', `${fr.T.count} instructions`, 'quadruples']; break; }
        case 'pseudo': html = `<pre class="cl-code" style="font-size:14px">${esc(CL.toLang(fr.A.parsed.body, fr.p.lang === 'pseudo' ? 'py' : 'pseudo'))}</pre>`; pills = ['TRANSLATE', 'AST → text', fr.p.lang === 'pseudo' ? 'Python' : 'pseudocode']; break;
      }
      box.innerHTML = html;
      head.innerHTML = `<span class="ht-pill">${pills[0]}</span><span class="ht-pill b">${esc(pills[1])}</span><span class="ht-pill g">${esc(pills[2])}</span>`;
      calc.textContent = fr.t;
    }
    const sel = kit.h('select', { 'aria-label': 'Program to analyse', class: 'btn btn-sm' });
    sel.innerHTML = PROGS.map((p, k) => `<option value="${k}">${p.name}</option>`).join('');
    sel.addEventListener('change', () => { prog = +sel.value; kit.setFrames(build(), true); });
    ctrl.appendChild(sel);
    const link = kit.h('a', { class: 'btn btn-sm', href: '../../code-lab.html' }, 'Open the Code Lab with your own code →'); ctrl.appendChild(link);
    return { frames: build(), render };
  });
})();
