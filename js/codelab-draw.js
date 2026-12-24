/* VisualCS Code Lab drawing: layered (Sugiyama) graph layout, tidy tree layout and SVG output. No DOM needed. */
(function () {
  const root = typeof window !== 'undefined' ? window : globalThis;
  const VCS = root.VCS = root.VCS || {};
  const CL = VCS.codelab = VCS.codelab || {};

  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const CW = 7.3, LH = 16;
  const COL = { blue: '#2563eb', green: '#059669', red: '#dc2626', amber: '#d97706', purple: '#7c3aed', slate: '#64748b', teal: '#0d9488', pink: '#db2777', cyan: '#0891b2', orange: '#ea580c' };
  const hexA = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };
  const textW = lines => Math.max(...lines.map(s => [...String(s)].length), 1) * CW;

  function sizeOf(n) {
    const lines = n.lines && n.lines.length ? n.lines : [''];
    const tw = textW(lines), th = lines.length * LH;
    const shape = n.shape || 'rect';
    if (shape === 'diamond') return { w: Math.max(70, tw * 1.35 + 34), h: Math.max(44, th * 1.6 + 22) };
    if (shape === 'hex') return { w: tw + 40, h: th + 16 };
    if (shape === 'circle') { const d = Math.max(30, tw + 16, th + 10); return { w: d, h: Math.min(d, th + 18) }; }
    if (shape === 'para') return { w: tw + 46, h: th + 16 };
    if (shape === 'stadium') return { w: tw + 36, h: th + 14 };
    if (shape === 'dot') return { w: 12, h: 12 };
    return { w: tw + 24, h: th + 14 };
  }

  /* -------------------------------------------------------------- layered layout */
  function layered(nodes, layoutEdges, o) {
    o = o || {};
    const n = nodes.length, rankSep = o.rankSep || 46, nodeSep = o.nodeSep || 26;
    const idx = new Map(nodes.map((x, i) => [x.id, i]));
    const E = layoutEdges.map(e => ({ a: idx.get(e.from), b: idx.get(e.to), back: !!e.back })).filter(e => e.a != null && e.b != null && e.a !== e.b);
    // cycle removal: honour given back edges, then DFS for any remaining cycle
    const out = Array.from({ length: n }, () => []);
    E.forEach((e, k) => { if (!e.back) out[e.a].push(k); });
    const state = new Array(n).fill(0);
    const order0 = (o.roots || []).map(r => idx.get(r)).filter(x => x != null).concat([...Array(n).keys()]);
    const stack = [];
    for (const s of order0) {
      if (state[s]) continue;
      stack.push([s, 0]); state[s] = 1;
      while (stack.length) {
        const top = stack[stack.length - 1], [u, k] = top;
        if (k < out[u].length) { top[1]++; const e = E[out[u][k]]; if (state[e.b] === 1) e.back = true; else if (!state[e.b]) { state[e.b] = 1; stack.push([e.b, 0]); } }
        else { state[u] = 2; stack.pop(); }
      }
    }
    const D = E.map(e => e.back ? { a: e.b, b: e.a, src: e } : { a: e.a, b: e.b, src: e });
    // longest-path ranking
    const indeg = new Array(n).fill(0), succ = Array.from({ length: n }, () => []);
    D.forEach(d => { indeg[d.b]++; succ[d.a].push(d.b); });
    const rank = new Array(n).fill(0), q = []; for (const s of order0) if (!indeg[s] && !q.includes(s)) q.push(s);
    const tmpIn = indeg.slice(); let head = 0;
    while (head < q.length) { const u = q[head++]; for (const v of succ[u]) { rank[v] = Math.max(rank[v], rank[u] + 1); if (--tmpIn[v] === 0) q.push(v); } }
    if (o.rank) nodes.forEach((x, i) => { if (o.rank[x.id] != null) rank[i] = o.rank[x.id]; });
    // pull sources down next to their first successor (keeps parameters, constants close to use)
    if (!o.rank) for (let i = 0; i < n; i++) if (!indeg[i] && succ[i].length && !(o.roots || []).includes(nodes[i].id) && i !== order0[0]) rank[i] = Math.max(rank[i], Math.min(...succ[i].map(v => rank[v])) - 1);
    // virtual nodes
    const V = nodes.map((x, i) => ({ i, w: x.w, h: x.h, r: rank[i], real: true }));
    const chains = [];
    D.forEach(d => { const ch = [d.a]; let prev = d.a; for (let r = rank[d.a] + 1; r < rank[d.b]; r++) { const v = V.length; V.push({ i: v, w: 6, h: 6, r, real: false }); ch.push(v); prev = v; } ch.push(d.b); void prev; chains.push({ ch, src: d.src }); });
    const R = Math.max(0, ...V.map(v => v.r)) + 1;
    const up = V.map(() => []), dn = V.map(() => []);
    chains.forEach(c => { for (let k = 0; k + 1 < c.ch.length; k++) { dn[c.ch[k]].push(c.ch[k + 1]); up[c.ch[k + 1]].push(c.ch[k]); } });
    // initial order: DFS order
    const layers = Array.from({ length: R }, () => []), seen = new Set();
    const dfs = u => { if (seen.has(u)) return; seen.add(u); layers[V[u].r].push(u); dn[u].forEach(dfs); };
    order0.forEach(dfs); V.forEach(v => dfs(v.i));
    const pos = new Array(V.length).fill(0); const setPos = () => layers.forEach(L => L.forEach((v, k) => { pos[v] = k; }));
    setPos();
    const crossings = () => { let c = 0; for (let r = 0; r + 1 < R; r++) { const es = []; layers[r].forEach(u => dn[u].forEach(v => es.push([pos[u], pos[v]]))); for (let a = 0; a < es.length; a++) for (let b = a + 1; b < es.length; b++) if ((es[a][0] - es[b][0]) * (es[a][1] - es[b][1]) < 0) c++; } return c; };
    let best = layers.map(L => L.slice()), bestC = crossings();
    for (let it = 0; it < 24 && bestC > 0; it++) {
      const down = it % 2 === 0;
      const rs = down ? [...Array(R).keys()].slice(1) : [...Array(R).keys()].reverse().slice(1);
      for (const r of rs) {
        const L = layers[r], nb = down ? up : dn;
        const bc = new Map(L.map(v => { const ps = nb[v].map(u => pos[u]); return [v, ps.length ? ps.reduce((a, b) => a + b, 0) / ps.length : pos[v]]; }));
        L.sort((a, b) => bc.get(a) - bc.get(b) || pos[a] - pos[b]);
        L.forEach((v, k) => { pos[v] = k; });
      }
      const c = crossings(); if (c < bestC) { bestC = c; best = layers.map(L => L.slice()); }
    }
    best.forEach((L, r) => { layers[r] = L; }); setPos();
    // x coordinates: least-squares placement keeping order and spacing (pool-adjacent-violators per layer)
    const X = new Array(V.length).fill(0);
    layers.forEach(L => { let x = 0; L.forEach(v => { X[v] = x + V[v].w / 2; x += V[v].w + nodeSep; }); });
    const place = (L, want) => {
      const off = [], blocks = []; let acc = 0;
      L.forEach((v, k) => { if (k) acc += (V[L[k - 1]].w + V[v].w) / 2 + nodeSep; off.push(acc); });
      L.forEach((v, k) => {
        let b = { s: k, e: k, sum: want[k] - off[k], cnt: 1 }; b.p = b.sum;
        while (blocks.length) { const pb = blocks[blocks.length - 1]; if (pb.p < b.p) break; b = { s: pb.s, e: b.e, sum: pb.sum + b.sum, cnt: pb.cnt + b.cnt }; b.p = b.sum / b.cnt; blocks.pop(); }
        blocks.push(b);
      });
      blocks.forEach(b => { for (let k = b.s; k <= b.e; k++) X[L[k]] = b.p + off[k]; });
    };
    for (let it = 0; it < 40; it++) {
      const down = it % 2 === 0, both = it >= 30;
      const rs = down ? [...Array(R).keys()] : [...Array(R).keys()].reverse();
      for (const r of rs) {
        const L = layers[r]; if (!L.length) continue;
        const want = L.map(v => { const nb = both ? up[v].concat(dn[v]) : (down ? up[v] : dn[v]); if (!nb.length) return X[v]; const wt = nb.map(u => (V[u].real && V[v].real ? 1 : 2.5)); return nb.reduce((a, u, k) => a + X[u] * wt[k], 0) / wt.reduce((a, b) => a + b, 0); });
        place(L, want);
      }
    }
    const minX = Math.min(...V.map(v => X[v.i] - v.w / 2)), pad = o.pad == null ? 16 : o.pad;
    V.forEach(v => { X[v.i] -= minX - pad; });
    const rh = Array.from({ length: R }, (_, r) => Math.max(8, ...layers[r].map(v => V[v].h)));
    const Y = []; let y = pad + (o.top || 0); for (let r = 0; r < R; r++) { Y[r] = y + rh[r] / 2; y += rh[r] + rankSep; }
    const P = nodes.map((x, i) => ({ x: X[i], y: Y[rank[i]], w: x.w, h: x.h, r: rank[i] }));
    const routes = new Map();
    chains.forEach(c => { const pts = c.ch.map(v => ({ x: X[v], y: Y[V[v].r], v })); routes.set(c.src, { pts: c.src.back ? pts.slice().reverse() : pts, back: c.src.back }); });
    const W = Math.max(...V.map(v => X[v.i] + v.w / 2)) + pad, H = y - rankSep + pad;
    return { P, idx, E, routes, W, H, crossings: bestC, ranks: R };
  }

  /* -------------------------------------------------------------- shapes */
  function shapeSVG(n, p, st) {
    const x = p.x - p.w / 2, y = p.y - p.h / 2, w = p.w, h = p.h;
    const a = `fill="${st.fill}" stroke="${st.stroke}" stroke-width="${st.sw || 1.6}"${st.dash ? ` stroke-dasharray="${st.dash}"` : ''}`;
    switch (n.shape) {
      case 'diamond': return `<polygon points="${p.x},${y} ${x + w},${p.y} ${p.x},${y + h} ${x},${p.y}" ${a}/>`;
      case 'hex': { const k = 12; return `<polygon points="${x + k},${y} ${x + w - k},${y} ${x + w},${p.y} ${x + w - k},${y + h} ${x + k},${y + h} ${x},${p.y}" ${a}/>`; }
      case 'para': { const k = 12; return `<polygon points="${x + k},${y} ${x + w},${y} ${x + w - k},${y + h} ${x},${y + h}" ${a}/>`; }
      case 'stadium': return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" ${a}/>`;
      case 'circle': return `<ellipse cx="${p.x}" cy="${p.y}" rx="${w / 2}" ry="${h / 2}" ${a}/>`;
      case 'dot': return `<circle cx="${p.x}" cy="${p.y}" r="5" ${a}/>`;
      case 'block': return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" ${a}/><line x1="${x}" y1="${y + 20}" x2="${x + w}" y2="${y + 20}" stroke="${st.stroke}" stroke-opacity=".5"/>`;
      default: return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${n.rx == null ? 7 : n.rx}" ${a}/>`;
    }
  }
  function nodeSVG(n, p) {
    const c = COL[n.color] || n.color || COL.blue;
    const st = { fill: n.fill || hexA(c, n.solid ? 0.9 : 0.12), stroke: c, dash: n.dash, sw: n.sw };
    const lines = n.lines || [''];
    let t = '';
    const y0 = p.y - (lines.length - 1) * LH / 2 + 4.5;
    lines.forEach((s, k) => {
      const bold = n.boldFirst && k === 0;
      const yy = n.shape === 'block' && k === 0 ? p.y - p.h / 2 + 14.5 : n.shape === 'block' ? p.y - p.h / 2 + 20 + LH * k + 4 : y0 + k * LH;
      const anchor = n.shape === 'block' && k > 0 ? 'start' : 'middle', xx = anchor === 'start' ? p.x - p.w / 2 + 10 : p.x;
      t += `<text x="${xx.toFixed(1)}" y="${yy.toFixed(1)}" text-anchor="${anchor}" class="cl-t${bold ? ' b' : ''}${n.mono === false ? '' : ' m'}"${n.solid ? ' fill="#fff"' : ''}>${esc(s)}</text>`;
    });
    if (n.badge) t += `<g><circle cx="${(p.x + p.w / 2 - 2).toFixed(1)}" cy="${(p.y - p.h / 2 + 2).toFixed(1)}" r="9" fill="${COL[n.badgeColor] || c}"/><text x="${(p.x + p.w / 2 - 2).toFixed(1)}" y="${(p.y - p.h / 2 + 5.5).toFixed(1)}" text-anchor="middle" class="cl-badge">${esc(n.badge)}</text></g>`;
    return `<g class="cl-node${n.dim ? ' dim' : ''}" data-id="${esc(n.id)}"${n.line ? ` data-line="${n.line}"` : ''} tabindex="0"><title>${esc(n.title || lines.join(' '))}</title>${shapeSVG(n, p, st)}${t}</g>`;
  }
  const MK = ['muted', 'green', 'red', 'amber', 'blue', 'purple', 'teal', 'pink', 'slate'];
  function markers(uid) { return MK.map(k => `<marker id="${uid}-${k}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${k === 'muted' ? 'var(--muted, #64748b)' : COL[k]}"/></marker>`).join(''); }
  const smooth = pts => { let d = `M${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`; for (let k = 1; k < pts.length; k++) { const a = pts[k - 1], b = pts[k], dy = (b.y - a.y) / 2; d += ` C${a.x.toFixed(1)},${(a.y + dy).toFixed(1)} ${b.x.toFixed(1)},${(b.y - dy).toFixed(1)} ${b.x.toFixed(1)},${b.y.toFixed(1)}`; } return d; };

  /** Draw a graph. spec: { nodes:[{id, lines, shape, color, ...}], edges:[{from,to,label,color,dash,back,arc}], layoutEdges?, title, desc, roots? } */
  function graph(spec) {
    const uid = 'g' + Math.random().toString(36).slice(2, 8);
    const nodes = spec.nodes.map(n => Object.assign({}, n, sizeOf(n), n.size || {}));
    const LE = spec.layoutEdges || spec.edges;
    const L = layered(nodes, LE, { roots: spec.roots, rankSep: spec.rankSep, nodeSep: spec.nodeSep, top: spec.top || 0, rank: spec.rank });
    const P = id => L.P[L.idx.get(id)];
    let W = L.W, H = L.H;
    const parts = [];
    const outCount = new Map(), outIdx = new Map();
    spec.edges.forEach(e => { if (e.from !== e.to && !e.arc) outCount.set(e.from, (outCount.get(e.from) || 0) + 1); });
    const sortedOut = new Map(); spec.edges.forEach(e => { if (e.from === e.to || e.arc) return; if (!sortedOut.has(e.from)) sortedOut.set(e.from, []); sortedOut.get(e.from).push(e); });
    sortedOut.forEach(list => list.sort((a, b) => (P(a.to) ? P(a.to).x : 0) - (P(b.to) ? P(b.to).x : 0)).forEach((e, k) => outIdx.set(e, k)));
    const labels = [];
    let arcExtent = 0, minLeft = 0, laneL = 0, laneR = 0;
    spec.edges.forEach(e => {
      const A = P(e.from), B = P(e.to); if (!A || !B) return;
      const c = e.color || 'muted', mk = `url(#${uid}-${MK.includes(c) ? c : 'muted'})`;
      const stroke = c === 'muted' ? 'var(--muted, #64748b)' : COL[c] || c;
      const attrs = `fill="none" stroke="${stroke}" stroke-width="${e.width || 1.6}"${e.dash ? ` stroke-dasharray="${e.dash}"` : ''} marker-end="${mk}" class="cl-edge" data-from="${esc(e.from)}" data-to="${esc(e.to)}"${e.opacity ? ` opacity="${e.opacity}"` : ''}`;
      if (e.from === e.to) { const x = A.x + A.w / 2, y = A.y; parts.push(`<path d="M${x},${y - 6} C${x + 38},${y - 30} ${x + 38},${y + 30} ${x},${y + 6}" ${attrs}/>`); if (e.label) labels.push([x + 30, y + 4, e.label, stroke]); return; }
      if (e.arc) {
        const side = e.arc === 'left' ? -1 : 1, x1 = A.x + side * A.w / 2, x2 = B.x + side * B.w / 2, y1 = A.y, y2 = B.y;
        const bulge = (e.bulge || 26) + Math.abs(y2 - y1) * 0.22;
        const cx = (side > 0 ? Math.max(x1, x2) : Math.min(x1, x2)) + side * bulge;
        if (side > 0) arcExtent = Math.max(arcExtent, cx + 10 - W); else minLeft = Math.min(minLeft, cx - 10);
        parts.push(`<path d="M${x1.toFixed(1)},${y1.toFixed(1)} C${cx.toFixed(1)},${y1.toFixed(1)} ${cx.toFixed(1)},${y2.toFixed(1)} ${(x2 + side * 2).toFixed(1)},${y2.toFixed(1)}" ${attrs}/>`);
        if (e.label) labels.push([cx - side * 6, (y1 + y2) / 2 + 4, e.label, stroke]);
        return;
      }
      const src = L.E.find(x => x.a === L.idx.get(e.from) && x.b === L.idx.get(e.to));
      const r = src && L.routes.get(src);
      let pts = r ? r.pts.map(p => ({ x: p.x, y: p.y })) : [{ x: A.x, y: A.y }, { x: B.x, y: B.y }];
      const goingUp = B.y < A.y - 1, same = Math.abs(B.y - A.y) < 1;
      const k = outIdx.get(e) || 0, cnt = outCount.get(e.from) || 1;
      const spread = cnt > 1 ? (k - (cnt - 1) / 2) * Math.min(A.w / (cnt + 0.5), 34) : 0;
      if (same) { const dir = B.x > A.x ? 1 : -1; pts = [{ x: A.x + dir * A.w / 2, y: A.y }, { x: B.x - dir * B.w / 2, y: B.y }]; parts.push(`<path d="M${pts[0].x},${pts[0].y} L${pts[1].x},${pts[1].y}" ${attrs}/>`); if (e.label) labels.push([(pts[0].x + pts[1].x) / 2, A.y - 5, e.label, stroke]); return; }
      if (goingUp) {
        // loop-back edge: leave from the right side, run up beside the nodes, enter the header from its right
        const side = A.x < B.x - B.w / 4 ? -1 : 1;
        const x1 = A.x + side * A.w / 2, x2 = B.x + side * B.w / 2;
        const lane = side > 0 ? (laneR++) : (laneL++);
        const span = Math.abs(A.y - B.y);
        const cx = side > 0 ? Math.max(x1, x2) + 22 + Math.min(60, span * 0.08) + lane * 12 : Math.min(x1, x2) - 22 - Math.min(60, span * 0.08) - lane * 12;
        if (side > 0) arcExtent = Math.max(arcExtent, cx + 12 - W); else minLeft = Math.min(minLeft, cx - 12);
        parts.push(`<path d="M${x1.toFixed(1)},${A.y.toFixed(1)} C${cx.toFixed(1)},${A.y.toFixed(1)} ${cx.toFixed(1)},${B.y.toFixed(1)} ${(x2 + side * 2).toFixed(1)},${B.y.toFixed(1)}" ${attrs}/>`);
        if (e.label) labels.push([cx - 4, (A.y + B.y) / 2, e.label, stroke]);
        return;
      }
      pts[0] = { x: A.x + spread, y: A.y + A.h / 2 * (A.w && nodes[L.idx.get(e.from)].shape === 'diamond' ? Math.max(0.25, 1 - Math.abs(spread) / (A.w / 2)) : 1) };
      pts[pts.length - 1] = { x: B.x, y: B.y - B.h / 2 - 1 };
      parts.push(`<path d="${smooth(pts)}" ${attrs}/>`);
      if (e.label) labels.push([pts[0].x + (spread < 0 ? -8 : spread > 0 ? 8 : 9), pts[0].y + 13, e.label, stroke, spread < 0 ? 'end' : 'start']);
    });
    W += Math.max(0, arcExtent);
    const shiftX = minLeft < 0 ? -minLeft : 0; W += shiftX;
    const lab = labels.map(([x, y, s, c, anc]) => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${anc || 'middle'}" class="cl-el" fill="${c}">${esc(s)}</text>`).join('');
    const ns = nodes.map(n => nodeSVG(n, P(n.id))).join('');
    const svg = `<svg class="cl-svg" viewBox="0 0 ${Math.ceil(W)} ${Math.ceil(H)}" width="${Math.ceil(W)}" height="${Math.ceil(H)}" role="img" aria-label="${esc(spec.title || 'graph')}" xmlns="http://www.w3.org/2000/svg"><title>${esc(spec.title || '')}</title>${spec.desc ? `<desc>${esc(spec.desc)}</desc>` : ''}<defs>${markers(uid)}</defs><g transform="translate(${shiftX.toFixed(1)},0)"><g class="cl-edges">${parts.join('')}</g><g class="cl-labels">${lab}</g><g class="cl-nodes">${ns}</g></g></svg>`;
    return { svg, w: W, h: H, layout: L, pos: P, crossings: L.crossings };
  }

  /* -------------------------------------------------------------- tidy tree */
  function tree(rootNode, o) {
    o = o || {};
    const uid = 't' + Math.random().toString(36).slice(2, 8), gap = o.gap || 14, levelSep = o.levelSep || 40;
    const style = o.style || (t => ({ lines: [t.k + (t.v ? '' : '')].concat(t.v ? [t.v] : []), color: 'blue' }));
    let count = 0;
    function prep(t, d) { const s = style(t); const node = Object.assign({ t, d, id: 'n' + count++, kids: [] }, s); Object.assign(node, sizeOf(node)); node.kids = (t.kids || []).map(c => prep(c, d + 1)); return node; }
    const R = prep(rootNode, 0);
    const levelH = []; (function lh(n) { levelH[n.d] = Math.max(levelH[n.d] || 0, n.h); n.kids.forEach(lh); })(R);
    // contour-based placement (relative x)
    function lay(n) {
      if (!n.kids.length) { n.rel = 0; return { l: [-n.w / 2], r: [n.w / 2] }; }
      const cs = n.kids.map(lay); let L = null, shifts = [];
      cs.forEach((c, k) => {
        if (!L) { shifts.push(0); L = { l: c.l.slice(), r: c.r.slice() }; return; }
        let s = -Infinity; for (let d = 0; d < Math.min(L.r.length, c.l.length); d++) s = Math.max(s, L.r[d] - c.l[d] + gap);
        shifts.push(s);
        for (let d = 0; d < c.l.length; d++) { if (d >= L.l.length) { L.l.push(c.l[d] + s); L.r.push(c.r[d] + s); } else L.r[d] = c.r[d] + s; }
      });
      const mid = (shifts[0] + shifts[shifts.length - 1]) / 2;
      n.kids.forEach((c, k) => { c.rel = shifts[k] - mid; });
      return { l: [-n.w / 2].concat(L.l.map(v => v - mid)), r: [n.w / 2].concat(L.r.map(v => v - mid)) };
    }
    const contour = lay(R); R.rel = 0;
    const ys = []; let y = 14; levelH.forEach((h, d) => { ys[d] = y + h / 2; y += h + levelSep; });
    const all = []; (function abs(n, x) { n.x = x + n.rel; n.y = ys[n.d]; all.push(n); n.kids.forEach(c => abs(c, n.x)); })(R, 0);
    const minX = Math.min(...all.map(n => n.x - n.w / 2)), maxX = Math.max(...all.map(n => n.x + n.w / 2));
    all.forEach(n => { n.x += 16 - minX; });
    const W = maxX - minX + 32, H = y - levelSep + 14;
    let edges = '', labs = '';
    all.forEach(n => n.kids.forEach(c => {
      const x1 = n.x, y1 = n.y + n.h / 2, x2 = c.x, y2 = c.y - c.h / 2, my = (y1 + y2) / 2;
      edges += `<path d="M${x1.toFixed(1)},${y1.toFixed(1)} C${x1.toFixed(1)},${my.toFixed(1)} ${x2.toFixed(1)},${my.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}" fill="none" stroke="var(--border-strong, #94a3b8)" stroke-width="1.5" class="cl-edge"/>`;
      if (c.t.edge && o.edgeLabels !== false) labs += `<text x="${((x1 + x2) / 2 + (x2 >= x1 ? 4 : -4)).toFixed(1)}" y="${(my + 3).toFixed(1)}" text-anchor="${x2 >= x1 ? 'start' : 'end'}" class="cl-el" fill="var(--muted, #64748b)">${esc(c.t.edge)}</text>`;
    }));
    const ns = all.map(n => nodeSVG(Object.assign({}, n, { id: n.id, line: n.t.line }), { x: n.x, y: n.y, w: n.w, h: n.h })).join('');
    const svg = `<svg class="cl-svg" viewBox="0 0 ${Math.ceil(W)} ${Math.ceil(H)}" width="${Math.ceil(W)}" height="${Math.ceil(H)}" role="img" aria-label="${esc(o.title || 'tree')}" xmlns="http://www.w3.org/2000/svg"><title>${esc(o.title || '')}</title><defs>${markers(uid)}</defs><g>${edges}</g><g>${labs}</g><g>${ns}</g></svg>`;
    return { svg, w: W, h: H, count: all.length, depth: levelH.length };
  }

  CL.draw = { graph, tree, layered, sizeOf, esc, COL };
})();
