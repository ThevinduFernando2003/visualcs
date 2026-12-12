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

  VCS.plot = plot;
})();
