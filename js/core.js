/* =========================================================
   VisualCS — core services (load after registry.js)
   The only global is window.VCS.
   - site-root resolution that works on file:// and GitHub Pages
   - localStorage wrapper + progress model
   - theme, DOM helpers, seeded RNG, number formatting
   ========================================================= */
(function () {
  const VCS = (window.VCS = window.VCS || {});

  /* ---------- root resolution ---------- */
  const me = document.currentScript || Array.from(document.scripts).find(s => /core\.js/.test(s.src));
  /** Absolute URL of the site root (folder containing index.html). */
  VCS.root = me ? new URL('../', me.src).href : './';
  /**
   * Build an absolute URL to a site file.
   * @param {string} p path relative to the site root, e.g. "topics/sql/sql-joins.html"
   * @returns {string}
   */
  VCS.url = p => VCS.root + p;

  /* ---------- storage ---------- */
  const mem = {};
  const ls = (() => {
    try { const k = '__vcs'; window.localStorage.setItem(k, '1'); window.localStorage.removeItem(k); return window.localStorage; }
    catch (e) { return null; }
  })();

  VCS.store = {
    /** Read a JSON value; returns def if missing or unreadable. */
    get(key, def) {
      try {
        const raw = ls ? ls.getItem('vcs:' + key) : mem[key];
        return raw == null ? def : JSON.parse(raw);
      } catch (e) { return def; }
    },
    /** Write a JSON value and notify listeners via the "vcs:progress" event. */
    set(key, val, silent) {
      const raw = JSON.stringify(val);
      if (ls) { try { ls.setItem('vcs:' + key, raw); } catch (e) { mem[key] = raw; } } else mem[key] = raw;
      if (!silent) window.dispatchEvent(new CustomEvent('vcs:progress', { detail: { key } }));
    },
    /** Delete a key. */
    remove(key) { if (ls) ls.removeItem('vcs:' + key); delete mem[key]; },
    /** All VisualCS keys (without the "vcs:" prefix). */
    keys() { return ls ? Object.keys(ls).filter(k => k.startsWith('vcs:')).map(k => k.slice(4)) : Object.keys(mem); },
    /** Snapshot of all progress for export. */
    exportAll() { const o = {}; this.keys().forEach(k => { o[k] = this.get(k); }); return o; },
    /** Restore a snapshot produced by exportAll(). */
    importAll(obj) { Object.keys(obj || {}).forEach(k => this.set(k, obj[k], true)); window.dispatchEvent(new CustomEvent('vcs:progress', {})); },
    /** Remove every VisualCS key. */
    clearAll() { this.keys().forEach(k => this.remove(k)); window.dispatchEvent(new CustomEvent('vcs:progress', {})); }
  };

  /* ---------- progress model ---------- */
  const today = () => new Date().toISOString().slice(0, 10);
  VCS.progress = {
    done() { return VCS.store.get('done', []); },
    isDone(id) { return this.done().includes(id); },
    /** Toggle completion; returns the new state. */
    toggleDone(id) {
      const d = this.done(); const i = d.indexOf(id);
      if (i >= 0) d.splice(i, 1); else d.push(id);
      VCS.store.set('done', d); this.touchStreak(); return i < 0;
    },
    bookmarks() { return VCS.store.get('bookmarks', []); },
    isBookmarked(id) { return this.bookmarks().includes(id); },
    /** Toggle bookmark; returns the new state. */
    toggleBookmark(id) {
      const b = this.bookmarks(); const i = b.indexOf(id);
      if (i >= 0) b.splice(i, 1); else b.unshift(id);
      VCS.store.set('bookmarks', b); return i < 0;
    },
    /** Record a topic visit (for "continue where you left off" and streaks). */
    visit(id) { const v = VCS.store.get('visited', {}); v[id] = Date.now(); VCS.store.set('visited', v, true); this.touchStreak(); },
    visited() { return VCS.store.get('visited', {}); },
    /** Quiz record {best,last,total,attempts,at,wrong:[]} or null. */
    quiz(id) { return VCS.store.get('quiz:' + id, null); },
    sections(id) { return VCS.store.get('seen:' + id, []); },
    /** Mark a section letter (A–M) as viewed. */
    markSection(id, letter) {
      const s = this.sections(id);
      if (!s.includes(letter)) { s.push(letter); VCS.store.set('seen:' + id, s, true); }
    },
    /** Exam readiness 0–100: 40% sections viewed, 40% best quiz score, 20% marked complete. */
    readiness(id) {
      const seen = Math.min(this.sections(id).length, 13) / 13;
      const q = this.quiz(id); const qs = q && q.total ? q.best / q.total : 0;
      return Math.round((seen * 0.4 + qs * 0.4 + (this.isDone(id) ? 0.2 : 0)) * 100);
    },
    /** Update the daily study streak. */
    touchStreak() {
      const s = VCS.store.get('streak', { days: [], }); const d = today();
      if (!s.days.includes(d)) { s.days.push(d); s.days = s.days.slice(-400); VCS.store.set('streak', s, true); }
    },
    /** Current consecutive-day streak length. */
    streak() {
      const days = new Set(VCS.store.get('streak', { days: [] }).days);
      let n = 0; const dt = new Date();
      if (!days.has(today())) dt.setDate(dt.getDate() - 1);
      while (days.has(dt.toISOString().slice(0, 10))) { n++; dt.setDate(dt.getDate() - 1); }
      return n;
    }
  };

  /* ---------- theme ---------- */
  VCS.theme = {
    get() {
      const saved = VCS.store.get('theme', null);
      if (saved) return saved;
      return window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    },
    apply(t) { document.documentElement.setAttribute('data-theme', t); },
    toggle() {
      const t = this.get() === 'dark' ? 'light' : 'dark';
      VCS.store.set('theme', t, true); this.apply(t);
      window.dispatchEvent(new CustomEvent('vcs:theme', { detail: t }));
    }
  };
  VCS.theme.apply(VCS.theme.get());

  /* ---------- DOM helpers ---------- */
  /**
   * Create an element.
   * @param {string} tag
   * @param {Object} [attrs] attributes; "class" sets className, on* functions become listeners
   * @param {string} [html] innerHTML
   */
  VCS.h = function (tag, attrs, html) {
    const el = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      const v = attrs[k];
      if (k === 'class') el.className = v;
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (v !== undefined && v !== null && v !== false) el.setAttribute(k, v === true ? '' : v);
    }
    if (html !== undefined) el.innerHTML = html;
    return el;
  };
  /** Escape text for safe HTML insertion. */
  VCS.esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  /** Read a CSS custom property from body (falls back to :root). */
  VCS.cssVar = name => (getComputedStyle(document.body || document.documentElement).getPropertyValue(name) || '').trim();
  /** Is reduced motion requested? */
  VCS.reducedMotion = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ---------- numbers ---------- */
  /** Format to fixed decimals (default 4), trimming "-0". */
  VCS.fmt = (x, d = 4) => { const s = Number(x).toFixed(d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; };
  /** Round to d decimals as a number. */
  VCS.round = (x, d = 4) => Math.round(x * 10 ** d) / 10 ** d;
  VCS.sigmoid = z => 1 / (1 + Math.exp(-z));
  VCS.clamp = (x, a, b) => Math.max(a, Math.min(b, x));

  /**
   * Seeded pseudo-random generator (mulberry32). Same seed → same data,
   * so every learner sees exactly what the narrator describes.
   * @param {number} seed
   * @returns {{next:function():number, range:function(number,number):number, int:function(number,number):number, normal:function(number,number):number, pick:function(Array):*}}
   */
  VCS.rng = function (seed) {
    let a = seed >>> 0;
    const next = () => {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    return {
      next,
      range: (lo, hi) => lo + (hi - lo) * next(),
      int: (lo, hi) => Math.floor(lo + (hi - lo + 1) * next()),
      normal(mu = 0, sd = 1) {
        const u = Math.max(next(), 1e-12), v = next();
        return mu + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
      },
      pick: arr => arr[Math.floor(next() * arr.length)]
    };
  };

  /* ---------- content registries (filled by js/content/*.js and js/viz/*.js) ---------- */
  VCS.content = VCS.content || {};
  VCS.sims = VCS.sims || {};
  /** Register a topic's educational content (sections A–M). */
  VCS.defineTopic = (id, data) => { VCS.content[id] = data; };
  /** Register a topic's simulation builder for Section D. */
  VCS.defineSim = (id, builder) => { VCS.sims[id] = builder; };

  /**
   * Load classic scripts in order (file:// safe — no fetch). Missing files resolve to false.
   * @param {string[]} paths site-relative paths
   * @returns {Promise<boolean[]>}
   */
  VCS.loadScripts = function (paths) {
    return paths.reduce((chain, p) => chain.then(acc => new Promise(res => {
      const s = document.createElement('script');
      s.src = VCS.url(p);
      s.onload = () => res(acc.concat(true));
      s.onerror = () => res(acc.concat(false));
      document.body.appendChild(s);
    })), Promise.resolve([]));
  };
  /** Load every topic's content file (for glossary, cheat sheets, mock exam). */
  VCS.loadAllContent = () => VCS.loadScripts((VCS.dist ? [] : ['js/algos.js']).concat(VCS.topics.map(t => 'js/content/' + t.id + '.js'))).then(r => (VCS.dist && r.length > VCS.topics.length ? r.slice(1) : r));

  /** A structured 10-mark essay answer built from the topic's own sections (used when an essay has no hand-written answer). */
  VCS.essay = function (c) {
    const plain = x => String(x || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').replace(/ ([.,;:])/g, '$1').trim();
    const names = arr => (arr || []).map(r => plain(r[0])).join('; ');
    const g = c.Gr || {};
    /* first sentences of the definition, ending at a full stop after about 350 characters */
    const lead = t => { const m = t.slice(350).search(/[.!?](\s|$)/); return m < 0 ? t : t.slice(0, 350 + m + 1); };
    return `<p><b>Plan for full marks:</b> define → explain how it works → give the key formulas → work an example → evaluate → apply.</p><ol>
      <li><b>Definition and purpose.</b> ${lead(plain(c.A.what))} ${plain(c.A.why)}</li>
      <li><b>How it works.</b> ${plain(c.A.happens)}<ul>${(c.E || []).map(r => `<li><b>${r[0]}</b>: ${plain(r[1])} <i>(e.g. ${plain(r[3])})</i></li>`).join('')}</ul></li>
      ${c.C && c.C.math ? `<li><b>Key formulas.</b>${c.C.math}</li>` : ''}
      ${g.result ? `<li><b>Worked example.</b> ${plain(g.intro)} ${plain(g.result)}</li>` : ''}
      <li><b>Evaluation.</b> Strengths: ${names(c.I.adv)}. Weaknesses: ${names(c.I.dis)}. Limits: ${names(c.I.lim)}.</li>
      <li><b>Applications.</b> ${names(c.I.apps)}.</li></ol>
      <p class="faint">Compare with the model explanation in section L and the marking scheme below.</p>`;
  };

  /** Topics in registry order with their neighbours. */
  VCS.neighbours = function (id) {
    const i = VCS.topics.findIndex(t => t.id === id);
    return { prev: VCS.topics[i - 1] || null, next: VCS.topics[i + 1] || null };
  };
})();
