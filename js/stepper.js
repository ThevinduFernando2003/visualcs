/* =========================================================
   VisualCS — Stepper (timeline engine) + Flow (SVG diagram engine)

   Stepper: Play / Pause / Prev / Next / Reset / Speed / jump-to-step,
   progress bar, aria-live narrator, keyboard (Space ← → R),
   pauses when the tab is hidden, honours prefers-reduced-motion.

   Flow: draws architecture diagrams from a compact spec, with
   tooltips, active highlighting, cell rows (e.g. log offsets),
   notes, and data packets that physically travel along edges.
   ========================================================= */
(function () {
  const VCS = (window.VCS = window.VCS || {});
  const NS = 'http://www.w3.org/2000/svg';

  /* ======================= STEPPER ======================= */
  /**
   * A frame is { t: title, x: narration html, s: stage index (Section E),
   * who?: active component text, data?: what-changed html, dur?: ms }.
   */
  class Stepper {
    /**
     * @param {Object} o
     * @param {HTMLElement} o.host element that receives progress bar, narrator and controls
     * @param {HTMLElement} [o.root] the whole simulation box (for keyboard focus scope)
     * @param {Array<Object>} o.frames
     * @param {function(number, Object, Object)} o.render called as render(index, frame, {animate, dir})
     * @param {Array<string>} [o.stageNames] Section E stage titles
     */
    constructor(o) {
      this.frames = o.frames || [];
      this.render = o.render || (() => {});
      this.stageNames = o.stageNames || [];
      this.root = o.root || o.host;
      this.i = 0;
      this.speed = 1;
      this.playing = false;
      this.timer = null;
      this.listeners = [];
      this.base = o.baseDelay || 2600;
      this._build(o.host);
      this._keys();
      document.addEventListener('visibilitychange', () => { if (document.hidden) this.pause(); });
      this.goTo(0, false);
    }

    _build(host) {
      const { h } = VCS;
      this.bar = h('div', { class: 'progress', role: 'progressbar', 'aria-label': 'Simulation progress', 'aria-valuemin': 0 }, '<i></i>');
      this.narr = h('div', { class: 'narrator', 'aria-live': 'polite' });
      this.ctrl = h('div', { class: 'stepper', role: 'group', 'aria-label': 'Simulation controls' }, `
        <button class="btn btn-primary" data-s="play" title="Play / Pause (Space)">▶ Play</button>
        <button class="btn" data-s="prev" title="Previous step (←)">⏮ Prev</button>
        <button class="btn" data-s="next" title="Next step (→)">Next ⏭</button>
        <button class="btn" data-s="reset" title="Reset (R)">↺ Reset</button>
        <label class="speed">Speed <select data-s="speed" aria-label="Playback speed">
          <option value="0.5">0.5×</option><option value="1" selected>1×</option><option value="1.5">1.5×</option><option value="2">2×</option></select></label>
        <span class="faint" style="font-size:.78rem" title="Keyboard shortcuts">⌨ Space · ← → · R</span>
        <span class="count" aria-live="off"></span>`);
      host.append(this.bar, this.narr, this.ctrl);
      this.playBtn = this.ctrl.querySelector('[data-s=play]');
      this.ctrl.addEventListener('click', e => {
        const b = e.target.closest('[data-s]'); if (!b) return;
        const s = b.dataset.s;
        if (s === 'play') this.toggle();
        else if (s === 'prev') { this.pause(); this.prev(); }
        else if (s === 'next') { this.pause(); this.next(); }
        else if (s === 'reset') this.reset();
      });
      this.ctrl.querySelector('[data-s=speed]').addEventListener('change', e => { this.speed = +e.target.value; if (this.playing) this._schedule(); });
      this.bar.addEventListener('click', e => {
        const r = this.bar.getBoundingClientRect();
        this.pause(); this.goTo(Math.round(((e.clientX - r.left) / r.width) * (this.frames.length - 1)));
      });
    }

    _keys() {
      document.addEventListener('keydown', e => {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        const tag = (e.target.tagName || '').toLowerCase();
        if (/input|textarea|select/.test(tag) || e.target.isContentEditable) return;
        const r = this.root.getBoundingClientRect();
        const visible = r.top < innerHeight * 0.7 && r.bottom > innerHeight * 0.3;
        if (!visible && !this.root.contains(document.activeElement)) return;
        if (e.key === ' ' || e.code === 'Space') { if (tag === 'button') return; e.preventDefault(); this.toggle(); }
        else if (e.key === 'ArrowRight') { e.preventDefault(); this.pause(); this.next(); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); this.pause(); this.prev(); }
        else if (e.key === 'r' || e.key === 'R') { this.reset(); }
      });
    }

    /** Subscribe to step changes: fn(index, frame). */
    on(fn) { this.listeners.push(fn); }

    /** Jump to frame i. animate=true plays transitions (only for forward single steps). */
    goTo(i, animate) {
      if (!this.frames.length) return;
      const prev = this.i;
      this.i = VCS.clamp(i, 0, this.frames.length - 1);
      const f = this.frames[this.i];
      const anim = animate !== undefined ? animate : this.i === prev + 1;
      this.render(this.i, f, { animate: anim && !VCS.reducedMotion(), dir: this.i - prev, speed: this.speed });
      this._narrate(f);
      this.bar.querySelector('i').style.width = (this.frames.length > 1 ? (this.i / (this.frames.length - 1)) * 100 : 100) + '%';
      this.bar.setAttribute('aria-valuemax', this.frames.length);
      this.bar.setAttribute('aria-valuenow', this.i + 1);
      this.ctrl.querySelector('.count').textContent = `Step ${this.i + 1} / ${this.frames.length}`;
      this.ctrl.querySelector('[data-s=prev]').disabled = this.i === 0;
      this.ctrl.querySelector('[data-s=next]').disabled = this.i === this.frames.length - 1;
      this.listeners.forEach(fn => fn(this.i, f));
    }

    _narrate(f) {
      const stage = f.s != null && this.stageNames[f.s] ? `<div class="n-stage">Stage ${f.s + 1} · ${this.stageNames[f.s]}</div>` : '';
      const who = f.who ? `<div class="n-meta"><b>Active:</b> ${f.who}</div>` : '';
      const data = f.data ? `<div class="n-meta"><b>Data:</b> ${f.data}</div>` : '';
      this.narr.innerHTML = `<div class="n-badge">${this.i + 1}</div><div>${stage}<h4>${f.t || ''}</h4><p>${f.x || ''}</p>${who}${data}</div>`;
      this.narr.classList.remove('flash'); void this.narr.offsetWidth; this.narr.classList.add('flash');
    }

    next() { if (this.i < this.frames.length - 1) this.goTo(this.i + 1, true); else this.pause(); }
    prev() { this.goTo(this.i - 1, false); }
    reset() { this.pause(); this.goTo(0, false); }
    toggle() { this.playing ? this.pause() : this.play(); }

    play() {
      if (this.i >= this.frames.length - 1) this.goTo(0, false);
      this.playing = true;
      this.playBtn.innerHTML = '⏸ Pause'; this.playBtn.classList.add('playing');
      this._schedule();
    }
    pause() {
      this.playing = false; clearTimeout(this.timer);
      this.playBtn.innerHTML = '▶ Play'; this.playBtn.classList.remove('playing');
    }
    _schedule() {
      clearTimeout(this.timer);
      const f = this.frames[this.i] || {};
      this.timer = setTimeout(() => {
        if (!this.playing) return;
        if (this.i >= this.frames.length - 1) { this.pause(); return; }
        this.next(); this._schedule();
      }, (f.dur || this.base) / this.speed);
    }

    /** Replace the frames (e.g. new dataset). keep=true keeps the index if valid. */
    setFrames(frames, keep) {
      this.pause(); this.frames = frames;
      this.goTo(keep ? Math.min(this.i, frames.length - 1) : 0, false);
    }
    /** First frame index whose stage equals s. */
    frameOfStage(s) { const i = this.frames.findIndex(f => f.s === s); return i < 0 ? 0 : i; }
  }
  VCS.Stepper = Stepper;

  /* ======================= FLOW (SVG) ======================= */
  const PAL = {
    blue: '#2563eb', green: '#16a34a', purple: '#7c3aed', red: '#dc2626', amber: '#d97706', teal: '#0d9488',
    pink: '#db2777', slate: '#64748b', cyan: '#0891b2', orange: '#ea580c', indigo: '#4f46e5', lime: '#65a30d',
    yellow: '#ca8a04', violet: '#8b5cf6', navy: '#1e3a8a', grey: '#64748b'
  };
  /** Resolve a colour key ('p', 's', palette name or hex) to hex. */
  VCS.color = function (k) {
    if (!k) return PAL.slate;
    if (k === 'p') return VCS.cssVar('--tp') || PAL.indigo;
    if (k === 's') return VCS.cssVar('--ts') || PAL.cyan;
    return PAL[k] || k;
  };
  VCS.palette = PAL;
  /** hex → rgba string. */
  VCS.rgba = function (hex, a) {
    let h = String(hex).replace('#', '');
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    const n = parseInt(h, 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  };
  const S = (tag, attrs, parent) => {
    const el = document.createElementNS(NS, tag);
    for (const k in attrs || {}) el.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(el);
    return el;
  };
  VCS.svgEl = S;

  /**
   * Flow diagram.
   * spec = { w, h, title, desc,
   *   groups: [[x,y,w,h,label,color]],
   *   nodes:  [[id,x,y,w,h,label,sub,color,tip]]  tip = string or {d:does,i:input,o:output}
   *   edges:  [[from,to,label,{via:[[x,y]],dash,curve,lx,ly}]],
   *   texts:  [[x,y,text,{size,color,anchor,weight}]] }
   */
  class Flow {
    constructor(host, spec, opts = {}) {
      this.spec = spec; this.opts = opts; this.nodes = {}; this.edges = {}; this.speed = 1;
      const svg = (this.svg = S('svg', { viewBox: `0 0 ${spec.w} ${spec.h}`, role: 'img', 'aria-labelledby': '' }));
      const uid = 'f' + Math.random().toString(36).slice(2, 8);
      const title = S('title', { id: uid + 't' }, svg); title.textContent = spec.title || 'Diagram';
      const desc = S('desc', { id: uid + 'd' }, svg); desc.textContent = spec.desc || '';
      svg.setAttribute('aria-labelledby', uid + 't ' + uid + 'd');
      const defs = S('defs', {}, svg);
      const mk = (id, col) => {
        const m = S('marker', { id, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, defs);
        S('path', { d: 'M0,0 L10,5 L0,10 z', fill: col }, m);
      };
      this.mid = uid; mk(uid + 'a', 'var(--border-strong)'); mk(uid + 'b', VCS.color('p'));
      this.gGroups = S('g', {}, svg); this.gEdges = S('g', {}, svg); this.gNodes = S('g', {}, svg);
      this.gTexts = S('g', {}, svg); this.gPackets = S('g', {}, svg);
      (spec.groups || []).forEach(g => this._group(g));
      (spec.nodes || []).forEach(n => this._node(n));
      (spec.edges || []).forEach(e => this._edge(e));
      (spec.texts || []).forEach(t => this.text(...t));
      host.appendChild(svg);
    }

    _group([x, y, w, h, label, color]) {
      const c = VCS.color(color || 'slate');
      const g = S('g', { class: 'vgroup' }, this.gGroups);
      S('rect', { x, y, width: w, height: h, rx: 16, stroke: c, fill: VCS.rgba(c, 0.035) }, g);
      const t = S('text', { x: x + 14, y: y + 18, fill: c }, g); t.textContent = label;
    }

    _node(n) {
      const [id, x, y, w, h, label, sub, color, tip] = n;
      const c = VCS.color(color);
      const g = S('g', { class: 'vnode', tabindex: 0, role: 'button', 'aria-label': label + (sub ? ' — ' + sub : '') }, this.gNodes);
      const box = S('rect', { class: 'box', x, y, width: w, height: h, rx: 12, fill: VCS.rgba(c, 0.12), stroke: c }, g);
      S('rect', { x, y, width: 6, height: h, rx: 3, fill: c }, g);
      const lbl = S('text', { class: 'lbl', x: x + w / 2 + 2, y: y + (sub || h < 46 ? 20 : h / 2 + 5), 'text-anchor': 'middle', style: 'fill:var(--text)' }, g);
      lbl.textContent = label;
      if (h < 46 && !sub) lbl.setAttribute('y', y + h / 2 + 5);
      if (sub) { const s = S('text', { class: 'sub', x: x + w / 2 + 2, y: y + 36, 'text-anchor': 'middle', style: 'fill:var(--muted)' }, g); s.textContent = sub; }
      const note = S('text', { class: 'note', x: x + w / 2 + 2, y: y + h - 9, 'text-anchor': 'middle', fill: c }, g);
      const cells = S('g', {}, g);
      this.nodes[id] = { id, x, y, w, h, label, sub, c, g, box, note, cells, tip };
      const show = e => this._tip(id, e);
      g.addEventListener('mouseenter', show);
      g.addEventListener('mousemove', show);
      g.addEventListener('mouseleave', () => VCS.hideTip && VCS.hideTip());
      g.addEventListener('focus', () => { const r = box.getBoundingClientRect(); this._tip(id, { clientX: r.right, clientY: r.top }); });
      g.addEventListener('blur', () => VCS.hideTip && VCS.hideTip());
      g.addEventListener('click', () => this.opts.onSelect && this.opts.onSelect(this.nodes[id], this.tipHtml(id)));
      g.addEventListener('keydown', e => { if (e.key === 'Enter') g.dispatchEvent(new Event('click')); });
    }

    /** HTML description of a node (for tooltips and the info panel). */
    tipHtml(id) {
      const n = this.nodes[id]; const t = n.tip;
      if (!t) return `<b>${n.label}</b>${n.sub || ''}`;
      if (typeof t === 'string') return `<b>${n.label}</b>${t}`;
      return `<b>${n.label}</b>${t.d || ''}${t.i ? `<br><span style="opacity:.8">⬅ In:</span> ${t.i}` : ''}${t.o ? `<br><span style="opacity:.8">➡ Out:</span> ${t.o}` : ''}`;
    }
    _tip(id, e) { if (VCS.showTip) VCS.showTip(this.tipHtml(id), e.clientX, e.clientY); }

    _anchor(n, toward) {
      const cx = n.x + n.w / 2, cy = n.y + n.h / 2;
      const dx = toward[0] - cx, dy = toward[1] - cy;
      if (!dx && !dy) return [cx, cy];
      const tx = dx ? (n.w / 2 + 3) / Math.abs(dx) : Infinity, ty = dy ? (n.h / 2 + 3) / Math.abs(dy) : Infinity;
      const t = Math.min(tx, ty);
      return [cx + dx * t, cy + dy * t];
    }

    _pathD(from, to, o = {}) {
      const A = this.nodes[from], B = this.nodes[to];
      const via = o.via || [];
      const ca = [A.x + A.w / 2, A.y + A.h / 2], cb = [B.x + B.w / 2, B.y + B.h / 2];
      const p0 = this._anchor(A, via[0] || cb), p1 = this._anchor(B, via[via.length - 1] || ca);
      if (o.curve && !via.length) {
        const mx = (p0[0] + p1[0]) / 2, my = (p0[1] + p1[1]) / 2;
        const nx = -(p1[1] - p0[1]), ny = p1[0] - p0[0], L = Math.hypot(nx, ny) || 1;
        return `M${p0} Q${mx + (nx / L) * o.curve},${my + (ny / L) * o.curve} ${p1}`;
      }
      return 'M' + [p0, ...via, p1].map(p => p.join(',')).join(' L');
    }

    _edge([from, to, label, o = {}]) {
      if (!this.nodes[from] || !this.nodes[to]) return;
      const g = S('g', { class: 'vedge' }, this.gEdges);
      const p = S('path', { d: this._pathD(from, to, o), 'marker-end': `url(#${this.mid}a)` }, g);
      if (o.dash) p.setAttribute('stroke-dasharray', '5 5');
      if (o.both) p.setAttribute('marker-start', `url(#${this.mid}a)`);
      if (o.color) p.style.stroke = VCS.color(o.color);
      if (label) {
        const t = S('text', { 'text-anchor': 'middle', style: 'paint-order:stroke;stroke:var(--surface);stroke-width:4px' }, g);
        t.textContent = label;
        requestAnimationFrame(() => {
          try { const len = p.getTotalLength(); const m = p.getPointAtLength(len / 2); t.setAttribute('x', m.x + (o.lx || 0)); t.setAttribute('y', m.y - 6 + (o.ly || 0)); } catch (e) { /* not rendered yet */ }
        });
      }
      this.edges[from + '>' + to] = { g, p, o };
    }

    /** Add a free text label. */
    text(x, y, str, o = {}) {
      const t = S('text', { x, y, 'text-anchor': o.anchor || 'start', 'font-size': o.size || 12, 'font-weight': o.weight || 600, style: `fill:${o.color ? VCS.color(o.color) : 'var(--muted)'}` }, this.gTexts);
      t.textContent = str; return t;
    }

    /**
     * Highlight components.
     * @param {Array<string>} ids active node ids
     * @param {Array<string>} [edges] active edge keys "from>to" (defaults to edges between active nodes)
     * @param {boolean} [dim=true] dim inactive nodes
     */
    setActive(ids = [], edges, dim = true) {
      const set = new Set(ids);
      for (const id in this.nodes) {
        const g = this.nodes[id].g;
        g.classList.toggle('active', set.has(id));
        g.classList.toggle('dim', dim && ids.length > 0 && !set.has(id));
      }
      const eset = new Set(edges || Object.keys(this.edges).filter(k => { const [a, b] = k.split('>'); return set.has(a) && set.has(b); }));
      for (const k in this.edges) {
        const e = this.edges[k];
        const on = eset.has(k);
        e.g.classList.toggle('active', on);
        e.g.classList.toggle('dim', dim && ids.length > 0 && !on);
        e.p.setAttribute('marker-end', `url(#${this.mid}${on ? 'b' : 'a'})`);
      }
    }

    /** Set a node's small mono note line. */
    setNote(id, text) { const n = this.nodes[id]; if (n) n.note.textContent = text || ''; }

    /** Set a node's label text. */
    setLabel(id, text) { const n = this.nodes[id]; if (n) n.g.querySelector('.lbl').textContent = text; }

    /**
     * Draw a row of cells inside a node (e.g. partition log entries).
     * Prefixes: "*" new, "~" faded (expired/consumed view), "!" alert, "^" pointer/selected.
     */
    setCells(id, arr) {
      const n = this.nodes[id]; if (!n) return;
      n.cells.innerHTML = '';
      if (!arr || !arr.length) { n.note.setAttribute('y', n.y + n.h - 9); return; }
      const pad = 12, gap = 3, clean = arr.map(r => String(r).replace(/^[*~!^]/, ''));
      const need = Math.max(24, Math.max(...clean.map(c => c.length)) * 5.9 + 10);
      const perRow = Math.max(1, Math.floor((n.w - pad * 2 + gap) / (need + gap)));
      const maxRows = Math.max(1, Math.floor((n.h - 46) / 24));
      let list = arr;
      if (arr.length > perRow * maxRows) {
        const max = Math.floor((n.w - pad * 2 + gap) / (24 + gap));
        list = arr.length > max ? arr.slice(arr.length - max) : arr;
      }
      const rows = list.length > perRow && list.length <= perRow * maxRows ? Math.ceil(list.length / perRow) : 1;
      const inRow = rows > 1 ? perRow : list.length;
      const cw = Math.min(n.cellMax || 62, Math.max(rows > 1 ? need : 0, (n.w - pad * 2 - gap * (inRow - 1)) / inRow), (n.w - pad * 2 - gap * (inRow - 1)) / inRow);
      list.forEach((raw, k) => {
        const r = rows > 1 ? Math.floor(k / perRow) : 0, cIdx = rows > 1 ? k % perRow : k;
        const cnt = rows > 1 ? Math.min(perRow, list.length - r * perRow) : list.length;
        const totalW = cnt * cw + (cnt - 1) * gap;
        const x = n.x + (n.w - totalW) / 2 + 2 + cIdx * (cw + gap);
        const y = n.y + n.h - 28 - (rows - 1 - r) * 24;
        let s = String(raw), cls = '';
        if ('*~!^'.includes(s[0])) { cls = { '*': 'new', '~': 'old', '!': 'alert', '^': 'ptr' }[s[0]]; s = s.slice(1); }
        const g = S('g', { class: 'cell ' + cls }, n.cells);
        const fill = cls === 'new' ? n.c : cls === 'alert' ? PAL.red : cls === 'ptr' ? VCS.rgba(n.c, 0.35) : 'var(--surface)';
        S('rect', { x, y, width: cw, height: 20, rx: 4, fill, stroke: cls === 'alert' ? PAL.red : n.c, opacity: cls === 'old' ? 0.35 : 1 }, g);
        const t = S('text', { x: x + cw / 2, y: y + 14, 'text-anchor': 'middle', style: `fill:${cls === 'new' || cls === 'alert' ? '#fff' : 'var(--text)'}`, opacity: cls === 'old' ? 0.45 : 1 }, g);
        t.textContent = s;
      });
      n.note.setAttribute('y', n.y + n.h - 33 - (rows - 1) * 24);
      return;
      n.note.setAttribute('y', n.y + n.h - 33);
    }

    /**
     * Animate a data packet travelling from one node to another.
     * @returns {Promise<void>}
     */
    packet(from, to, label = '', color, dur = 900) {
      if (!this.nodes[from] || !this.nodes[to]) return Promise.resolve();
      const c = VCS.color(color || 'p');
      let d, reverse = false;
      if (this.edges[from + '>' + to]) d = this.edges[from + '>' + to].p.getAttribute('d');
      else if (this.edges[to + '>' + from]) { d = this.edges[to + '>' + from].p.getAttribute('d'); reverse = true; }
      else d = this._pathD(from, to);
      const path = S('path', { d, fill: 'none', stroke: 'none' }, this.gPackets);
      const g = S('g', { class: 'vpacket' }, this.gPackets);
      const w = Math.max(18, String(label).length * 6.4 + 12);
      if (label) {
        S('rect', { x: -w / 2, y: -9, width: w, height: 18, rx: 9, fill: c }, g);
        const t = S('text', { 'text-anchor': 'middle', y: 4 }, g); t.textContent = label;
      } else S('circle', { r: 7, fill: c }, g);
      const len = path.getTotalLength();
      const total = dur / (this.speed || 1);
      return new Promise(res => {
        if (VCS.reducedMotion()) { path.remove(); g.remove(); res(); return; }
        const t0 = performance.now();
        const step = now => {
          let k = Math.min(1, (now - t0) / total);
          const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
          const p = path.getPointAtLength((reverse ? 1 - e : e) * len);
          g.setAttribute('transform', `translate(${p.x},${p.y})`);
          if (k < 1 && g.isConnected) requestAnimationFrame(step);
          else { path.remove(); g.remove(); res(); }
        };
        requestAnimationFrame(step);
      });
    }

    /** Remove all in-flight packets. */
    clearPackets() { this.gPackets.innerHTML = ''; }
  }
  VCS.Flow = Flow;

  /**
   * Build a Section-D simulation from a Flow spec and declarative steps.
   * Each step: { t, x, s, a:[active ids], e:[edge keys], p:[[from,to,label,color]],
   *              c:{nodeId:[cells]}, n:{nodeId:'note'}, l:{nodeId:'label'}, data }
   * Cells / notes / labels accumulate over steps, so jumping to any step
   * reproduces the exact state (Prev works without replaying).
   * @param {Object} spec Flow spec
   * @param {Array<Object>} steps
   * @param {Object} [opts] { tools(kit, flow, api) — add extra buttons }
   */
  VCS.flowSim = function (spec, steps, opts = {}) {
    return function (kit) {
      const flow = new Flow(kit.stage, spec, { onSelect: (n, html) => kit.info && kit.info(html) });
      steps.forEach(st => { if (!st.who && st.a && st.a.length) st.who = st.a.map(id => flow.nodes[id] ? flow.nodes[id].label : id).join(', '); });
      const api = {
        frames: steps,
        flow,
        render(i, f, ctx) {
          flow.speed = ctx.speed || 1;
          if (!f.who && f.a && f.a.length) f.who = f.a.map(id => flow.nodes[id] ? flow.nodes[id].label : id).join(', ');
          const cells = {}, notes = {}, labels = {};
          for (let j = 0; j <= i; j++) {
            const st = api.frames[j];
            for (const k in st.c || {}) cells[k] = j === i ? st.c[k] : st.c[k].map(s => String(s).replace(/^\*/, ''));
            Object.assign(notes, st.n || {}); Object.assign(labels, st.l || {});
          }
          for (const id in flow.nodes) {
            flow.setCells(id, cells[id] || []);
            flow.setNote(id, notes[id] || '');
            flow.setLabel(id, labels[id] || flow.nodes[id].label);
          }
          flow.setActive(f.a || [], f.e);
          flow.clearPackets();
          if (ctx.animate && f.p) f.p.forEach((p, k) => setTimeout(() => flow.packet(p[0], p[1], p[2], p[3], p[4] || 1100), k * 160 / (ctx.speed || 1)));
        }
      };
      if (opts.tools) opts.tools(kit, flow, api);
      return api;
    };
  };
})();
