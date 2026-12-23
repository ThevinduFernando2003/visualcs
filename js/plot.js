/* =========================================================
   VisualCS — canvas plotting kit (HiDPI-aware, theme-aware)
   Used by algorithm simulations (regression, clustering, …).
   Classes are drawn with distinct SHAPES as well as colours,
   so meaning never depends on colour alone.
   ========================================================= */
(function () {
  const VCS = (window.VCS = window.VCS || {});

  const plot = {};
  /** Series palette (colour-blind-friendly order) paired with shapes. */
  plot.pal = ['#2563eb', '#e11d48', '#16a34a', '#d97706', '#7c3aed', '#0891b2', '#db2777', '#65a30d'];
  plot.shapes = ['circle', 'tri', 'square', 'diamond', 'star', 'cross', 'hex', 'circle'];
  plot.glyph = ['●', '▲', '■', '◆', '★', '✚', '⬢', '●'];

  /** Current theme colours for canvas drawing. */
  plot.theme = () => ({
    text: VCS.cssVar('--text') || '#0f172a',
    muted: VCS.cssVar('--muted') || '#475569',
    faint: VCS.cssVar('--faint') || '#94a3b8',
    grid: VCS.cssVar('--border') || '#e2e8f0',
    axis: VCS.cssVar('--border-strong') || '#cbd5e1',
    surface: VCS.cssVar('--surface') || '#fff',
    tp: VCS.cssVar('--tp') || '#4f46e5',
    ts: VCS.cssVar('--ts') || '#0891b2'
  });

  /**
   * Create a HiDPI canvas with logical size w×h.
   * @returns {{cv:HTMLCanvasElement, ctx:CanvasRenderingContext2D, w:number, h:number, clear:function()}}
   */
  plot.canvas = function (host, w, h, label) {
    const cv = document.createElement('canvas');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = w * dpr; cv.height = h * dpr;
    cv.style.aspectRatio = w + ' / ' + h;
    cv.setAttribute('role', 'img');
    cv.setAttribute('aria-label', label || 'Interactive plot');
    const ctx = cv.getContext('2d');
    ctx.scale(dpr, dpr);
    host.appendChild(cv);
    return {
      cv, ctx, w, h,
      clear() { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); ctx.restore(); },
      /** Mouse event → logical canvas coordinates. */
      pos(e) { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * (w / r.width), (e.clientY - r.top) * (h / r.height)]; }
    };
  };

  /**
   * Draw axes with grid and return scale functions.
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number,y:number,w:number,h:number}} box plotting rectangle
   * @param {[number,number]} xr x range
   * @param {[number,number]} yr y range
   * @param {Object} [o] {xlabel, ylabel, xticks, yticks, grid:true, fmt, xfmt, yfmt}
   * @returns {{X:function(number):number, Y:function(number):number, ix:function(number):number, iy:function(number):number, box:Object}}
   */
  plot.axes = function (ctx, box, xr, yr, o = {}) {
    const th = plot.theme();
    const X = v => box.x + ((v - xr[0]) / (xr[1] - xr[0])) * box.w;
    const Y = v => box.y + box.h - ((v - yr[0]) / (yr[1] - yr[0])) * box.h;
    const ix = px => xr[0] + ((px - box.x) / box.w) * (xr[1] - xr[0]);
    const iy = py => yr[0] + ((box.y + box.h - py) / box.h) * (yr[1] - yr[0]);
    const nx = o.xticks || 5, ny = o.yticks || 5;
    const fmt = o.fmt || (v => (Math.abs(v) >= 100 ? v.toFixed(0) : +v.toFixed(2)) + '');
    const xfmt = o.xfmt || fmt, yfmt = o.yfmt || fmt;
    ctx.save();
    ctx.font = '11px ' + (VCS.cssVar('--mono') || 'monospace');
    ctx.lineWidth = 1;
    for (let i = 0; i <= nx; i++) {
      const v = xr[0] + ((xr[1] - xr[0]) * i) / nx, px = X(v);
      if (o.grid !== false) { ctx.strokeStyle = th.grid; ctx.beginPath(); ctx.moveTo(px, box.y); ctx.lineTo(px, box.y + box.h); ctx.stroke(); }
      ctx.fillStyle = th.faint; ctx.textAlign = 'center'; ctx.fillText(xfmt(v), px, box.y + box.h + 15);
    }
    for (let i = 0; i <= ny; i++) {
      const v = yr[0] + ((yr[1] - yr[0]) * i) / ny, py = Y(v);
      if (o.grid !== false) { ctx.strokeStyle = th.grid; ctx.beginPath(); ctx.moveTo(box.x, py); ctx.lineTo(box.x + box.w, py); ctx.stroke(); }
      ctx.fillStyle = th.faint; ctx.textAlign = 'right'; ctx.fillText(yfmt(v), box.x - 6, py + 4);
    }
    ctx.strokeStyle = th.axis; ctx.lineWidth = 1.5;
    ctx.strokeRect(box.x, box.y, box.w, box.h);
    ctx.fillStyle = th.muted; ctx.font = '600 12px ' + (VCS.cssVar('--font') || 'sans-serif');
    if (o.xlabel) { ctx.textAlign = 'center'; ctx.fillText(o.xlabel, box.x + box.w / 2, box.y + box.h + 32); }
    if (o.ylabel) { ctx.save(); ctx.translate(box.x - 38, box.y + box.h / 2); ctx.rotate(-Math.PI / 2); ctx.textAlign = 'center'; ctx.fillText(o.ylabel, 0, 0); ctx.restore(); }
    ctx.restore();
    return { X, Y, ix, iy, box };
  };

  /**
   * Draw one marker.
   * @param {string} shape circle|tri|square|diamond|star|cross|hex|ring
   */
  plot.point = function (ctx, x, y, shape, color, r = 5, o = {}) {
    ctx.save();
    ctx.beginPath();
    switch (shape) {
      case 'tri': ctx.moveTo(x, y - r * 1.2); ctx.lineTo(x + r * 1.1, y + r * 0.8); ctx.lineTo(x - r * 1.1, y + r * 0.8); ctx.closePath(); break;
      case 'square': ctx.rect(x - r * 0.9, y - r * 0.9, r * 1.8, r * 1.8); break;
      case 'diamond': ctx.moveTo(x, y - r * 1.25); ctx.lineTo(x + r * 1.1, y); ctx.lineTo(x, y + r * 1.25); ctx.lineTo(x - r * 1.1, y); ctx.closePath(); break;
      case 'star': for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.55 : r * 1.35; ctx.lineTo(x + rr * Math.cos(a), y + rr * Math.sin(a)); } ctx.closePath(); break;
      case 'cross': ctx.rect(x - r * 0.35, y - r * 1.1, r * 0.7, r * 2.2); ctx.rect(x - r * 1.1, y - r * 0.35, r * 2.2, r * 0.7); break;
      case 'hex': for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; ctx.lineTo(x + r * 1.1 * Math.cos(a), y + r * 1.1 * Math.sin(a)); } ctx.closePath(); break;
      default: ctx.arc(x, y, r, 0, Math.PI * 2);
    }
    if (o.hollow) { ctx.strokeStyle = color; ctx.lineWidth = o.lw || 2; ctx.stroke(); }
    else {
      ctx.globalAlpha = o.alpha == null ? 1 : o.alpha;
      ctx.fillStyle = color; ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = o.stroke || 'rgba(255,255,255,.9)'; ctx.lineWidth = o.lw || 1.2; ctx.stroke();
    }
    ctx.restore();
  };

  /** Polyline through points [[x,y],...] in pixel space. */
  plot.line = function (ctx, pts, color, width = 2, dash) {
    if (!pts.length) return;
    ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = width; if (dash) ctx.setLineDash(dash);
    ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke(); ctx.restore();
  };

  /** Text with optional background pill. */
  plot.label = function (ctx, str, x, y, o = {}) {
    const th = plot.theme();
    ctx.save();
    ctx.font = `${o.weight || 600} ${o.size || 12}px ${o.mono ? (VCS.cssVar('--mono') || 'monospace') : (VCS.cssVar('--font') || 'sans-serif')}`;
    ctx.textAlign = o.align || 'left'; ctx.textBaseline = o.base || 'alphabetic';
    if (o.bg) {
      const m = ctx.measureText(str), w = m.width + 10, hh = (o.size || 12) + 8;
      const bx = o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w + 5 : x - 5;
      ctx.fillStyle = o.bg; ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(bx, y - hh + 5, w, hh, 6); else ctx.rect(bx, y - hh + 5, w, hh);
      ctx.fill();
    }
    ctx.fillStyle = o.color || th.text; ctx.fillText(str, x, y);
    ctx.restore();
  };

  /** Circle outline (e.g. DBSCAN ε-neighbourhood). */
  plot.circle = function (ctx, x, y, r, color, o = {}) {
    ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    if (o.fill) { ctx.fillStyle = o.fill; ctx.fill(); }
    ctx.strokeStyle = color; ctx.lineWidth = o.lw || 1.5; if (o.dash) ctx.setLineDash(o.dash); ctx.stroke(); ctx.restore();
  };

  /** Euclidean distance. */
  plot.dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

  /**
   * Gaussian blobs dataset (seeded).
   * @returns {Array<[number,number,number]>} [x, y, label]
   */
  plot.blobs = function (seed, centers, n, sd) {
    const r = VCS.rng(seed); const out = [];
    centers.forEach((c, k) => { for (let i = 0; i < n; i++) out.push([r.normal(c[0], sd), r.normal(c[1], sd), k]); });
    return out;
  };

  /**
   * Animate a canvas redraw: calls draw(t) with t eased from 0 to 1 over ms.
   * Cancels any earlier animation on the same canvas; draws t = 1 at once when
   * animate is false or the reader prefers reduced motion.
   * @param {{cv:HTMLCanvasElement}} C canvas from plot.canvas
   */
  plot.animate = function (C, animate, ms, draw) {
    if (C._raf) cancelAnimationFrame(C._raf);
    C._raf = 0;
    if (window.__vcsDrawT0) draw(0); // test hook: every simulation must also draw its first animation frame
    if (!animate || VCS.reducedMotion()) { draw(1); return; }
    const t0 = performance.now();
    const ease = k => (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);
    const step = now => {
      const k = Math.min(1, (now - t0) / ms);
      draw(ease(k));
      C._raf = k < 1 ? requestAnimationFrame(step) : 0;
    };
    draw(0);
    C._raf = requestAnimationFrame(step);
  };

  /**
   * Arrow between two circles (automata, graphs). bend > 0 curves the edge; from === to draws a self-loop.
   * @param {Object} o {r1, r2, bend, label, lcolor, w, dash, loopDir ('up'|'down'), size}
   */
  plot.arrow = function (ctx, x1, y1, x2, y2, color, o = {}) {
    const th = plot.theme(), w = o.w || 2, r1 = o.r1 || 0, r2 = o.r2 || 0, hs = 8 + w;
    ctx.save(); ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = w; if (o.dash) ctx.setLineDash(o.dash);
    let lx, ly, tipX, tipY, ang;
    if (Math.abs(x1 - x2) < 1e-6 && Math.abs(y1 - y2) < 1e-6) {
      const s = o.loopDir === 'down' ? 1 : -1, R = r2 || 18, cy = y1 + s * R * 1.35;
      ctx.beginPath(); ctx.arc(x1, cy, R * 0.62, s > 0 ? -Math.PI * 0.15 : Math.PI * 0.15, s > 0 ? Math.PI * 1.15 : -Math.PI * 1.15, s < 0); ctx.stroke();
      tipX = x1 + R * 0.62 * Math.cos(s > 0 ? -Math.PI * 0.15 : Math.PI * 0.15) + 1; tipY = cy + R * 0.62 * Math.sin(s > 0 ? -Math.PI * 0.15 : Math.PI * 0.15); ang = s > 0 ? -Math.PI / 2 - 0.5 : Math.PI / 2 + 0.5;
      lx = x1; ly = cy + s * R * 0.62 + (s > 0 ? 14 : -5);
    } else {
      const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L, b = (o.bend || 0) * L;
      const cx = (x1 + x2) / 2 + nx * b, cy = (y1 + y2) / 2 + ny * b;
      const a1 = Math.atan2(cy - y1, cx - x1), a2 = Math.atan2(y2 - cy, x2 - cx);
      const sx = x1 + Math.cos(a1) * r1, sy = y1 + Math.sin(a1) * r1; tipX = x2 - Math.cos(a2) * r2; tipY = y2 - Math.sin(a2) * r2; ang = a2;
      const ex = tipX - Math.cos(a2) * hs * 0.6, ey = tipY - Math.sin(a2) * hs * 0.6;
      ctx.beginPath(); ctx.moveTo(sx, sy); if (o.bend) ctx.quadraticCurveTo(cx, cy, ex, ey); else ctx.lineTo(ex, ey); ctx.stroke();
      lx = o.bend ? (x1 + x2) / 4 + cx / 2 : (sx + tipX) / 2; ly = o.bend ? (y1 + y2) / 4 + cy / 2 : (sy + tipY) / 2;
    }
    ctx.setLineDash([]); ctx.beginPath(); ctx.moveTo(tipX, tipY);
    ctx.lineTo(tipX - hs * Math.cos(ang - 0.4), tipY - hs * Math.sin(ang - 0.4)); ctx.lineTo(tipX - hs * Math.cos(ang + 0.4), tipY - hs * Math.sin(ang + 0.4)); ctx.closePath(); ctx.fill();
    ctx.restore();
    if (o.label != null && o.label !== '') plot.label(ctx, String(o.label), lx, ly + 4, { size: o.size || 12, weight: 800, align: 'center', mono: true, color: o.lcolor || color, bg: th.surface });
    return [lx, ly];
  };

  /**
   * Tidy tree layout. node = {label, kids:[...]}; returns a flat list of {n, x, y, depth, parent}
   * with x in leaf-slot units (centred over children) and y = depth.
   */
  /**
   * Grid of text cells (simplex tableaux, cost matrices). rows: arrays of strings; o.colW: widths (or one width);
   * o.rowH; o.head: first row is a header; o.fill(i, j) → background colour or null; o.color(i, j) → text colour;
   * o.bold(i, j) → true for bold; o.size font size. Returns {x(j), y(i), w, h} cell geometry.
   */
  plot.table = function (ctx, x0, y0, rows, o = {}) {
    const th = plot.theme(), nC = Math.max(...rows.map(r => r.length)), cw = Array.isArray(o.colW) ? o.colW : new Array(nC).fill(o.colW || 60), rh = o.rowH || 24;
    const xs = [x0]; cw.forEach(w => xs.push(xs[xs.length - 1] + w));
    const geo = { x: j => xs[j], y: i => y0 + i * rh, w: j => cw[j], h: rh, right: xs[xs.length - 1], bottom: y0 + rows.length * rh };
    ctx.save();
    rows.forEach((r, i) => r.forEach((txt, j) => {
      const bg = o.fill ? o.fill(i, j) : null, head = o.head && i === 0;
      if (bg || head) { ctx.fillStyle = bg || VCS.rgba('#6366f1', 0.12); ctx.fillRect(xs[j], y0 + i * rh, cw[j], rh); }
      ctx.strokeStyle = th.grid; ctx.lineWidth = 1; ctx.strokeRect(xs[j] + 0.5, y0 + i * rh + 0.5, cw[j], rh);
      if (txt !== '' && txt != null) plot.label(ctx, String(txt), xs[j] + cw[j] / 2, y0 + i * rh + rh / 2 + (o.size || 12) * 0.36, { size: o.size || 12, align: 'center', mono: o.mono !== false, weight: head || (o.bold && o.bold(i, j)) ? 800 : 600, color: (o.color && o.color(i, j)) || th.text });
    }));
    ctx.restore();
    return geo;
  };

  plot.treeLayout = function (root, kids = n => n.kids || []) {
    const out = []; let slot = 0;
    (function walk(n, d, parent) {
      const rec = { n, depth: d, parent, x: 0, y: d }; out.push(rec);
      const ks = kids(n);
      if (!ks.length) { rec.x = slot++; return rec; }
      const xs = ks.map(k => walk(k, d + 1, rec).x); rec.x = (xs[0] + xs[xs.length - 1]) / 2; return rec;
    })(root, 0, null);
    return { nodes: out, width: Math.max(1, slot), depth: Math.max(...out.map(r => r.depth)) + 1 };
  };

  /**
   * Draw a tree into box {x, y, w, h}. o: {r, color(n), text(n), sub(n), upto (number of nodes to show, pre-order), edge}
   * @returns layout nodes with pixel px, py
   */
  plot.tree = function (ctx, root, box, o = {}) {
    const th = plot.theme(), Lt = plot.treeLayout(root, o.kids), r = o.r || 16;
    const sx = Lt.width > 1 ? (box.w - 2 * r) / (Lt.width - 1) : 0, sy = Lt.depth > 1 ? (box.h - 2 * r) / (Lt.depth - 1) : 0;
    Lt.nodes.forEach(q => { q.px = box.x + r + (Lt.width > 1 ? q.x * sx : (box.w - 2 * r) / 2); q.py = box.y + r + q.y * Math.min(sy, o.maxDy || 70); });
    const upto = o.upto == null ? Lt.nodes.length : o.upto, shown = new Set(o.visible ? Lt.nodes.filter(q => o.visible(q.n)) : Lt.nodes.slice(0, upto));
    Lt.nodes.forEach(q => { if (q.parent && shown.has(q)) plot.line(ctx, [[q.parent.px, q.parent.py], [q.px, q.py]], o.edge || th.muted, 1.6); });
    Lt.nodes.forEach(q => {
      if (!shown.has(q)) return; const c = o.color ? o.color(q.n) : '#2563eb', t = o.text ? o.text(q.n) : q.n.label;
      ctx.save(); ctx.beginPath(); ctx.arc(q.px, q.py, r, 0, Math.PI * 2); ctx.fillStyle = th.surface; ctx.fill(); ctx.fillStyle = VCS.rgba(c, 0.16); ctx.fill(); ctx.strokeStyle = c; ctx.lineWidth = o.hl && o.hl(q.n) ? 3.5 : 1.8; ctx.stroke(); ctx.restore();
      plot.label(ctx, t, q.px, q.py + 4.5, { size: o.size || (t.length > 3 ? 10 : 12), weight: 800, align: 'center', mono: true, color: c });
      if (o.sub) { const s = o.sub(q.n); if (s != null && s !== '') plot.label(ctx, String(s), q.px, q.py + r + 13, { size: 11, align: 'center', mono: true, color: th.muted, weight: 700, bg: th.surface }); }
    });
    return Lt.nodes;
  };


  VCS.plot = plot;
})();
