/* =========================================================
   VisualCS — interactions
   Tooltips, accordions, tabs, answer reveals, hover-definitions,
   scroll-spy for the section pill bar, reveal-on-scroll and the
   "Which should I choose?" decision helper.
   All behaviour is event-delegated, so content rendered later
   works automatically.
   ========================================================= */
(function () {
  const VCS = (window.VCS = window.VCS || {});

  /* ---------- tooltips ---------- */
  /** Show the shared tooltip near (x, y) in viewport coordinates. */
  VCS.showTip = function (html, x, y) {
    const t = VCS.tipEl; if (!t) return;
    t.innerHTML = html; t.classList.add('show');
    const r = t.getBoundingClientRect();
    let left = x + 14, top = y + 14;
    if (left + r.width > innerWidth - 8) left = x - r.width - 14;
    if (top + r.height > innerHeight - 8) top = y - r.height - 14;
    t.style.left = Math.max(8, left) + 'px'; t.style.top = Math.max(8, top) + 'px';
  };
  /** Hide the shared tooltip. */
  VCS.hideTip = function () { if (VCS.tipEl) VCS.tipEl.classList.remove('show'); };

  /** Definition lookup for hover terms: page terms (Section F) first, then all loaded content. */
  VCS.defineTerm = function (name) {
    const key = String(name).toLowerCase();
    const lists = [];
    if (VCS.page && VCS.page.F) lists.push(VCS.page.F);
    for (const id in VCS.content || {}) if (VCS.content[id].F) lists.push(VCS.content[id].F);
    for (const F of lists) {
      const f = F.find(x => x.term.toLowerCase() === key || (x.alias || []).some(a => a.toLowerCase() === key));
      if (f) return `<b>${f.term}</b>${f.def}`;
    }
    return null;
  };

  document.addEventListener('mouseover', e => {
    const el = e.target.closest('[data-term],[data-tip]');
    if (!el) return;
    const html = el.dataset.tip || VCS.defineTerm(el.dataset.term || el.textContent);
    if (html) { const r = el.getBoundingClientRect(); VCS.showTip(html, r.left, r.bottom); }
  });
  document.addEventListener('mouseout', e => { if (e.target.closest('[data-term],[data-tip]')) VCS.hideTip(); });
  document.addEventListener('focusin', e => {
    const el = e.target.closest('[data-term],[data-tip]'); if (!el) return;
    const html = el.dataset.tip || VCS.defineTerm(el.dataset.term || el.textContent);
    if (html) { const r = el.getBoundingClientRect(); VCS.showTip(html, r.left, r.bottom); }
  });
  document.addEventListener('focusout', e => { if (e.target.closest('[data-term],[data-tip]')) VCS.hideTip(); });

  /* ---------- accordions, reveals, tabs ---------- */
  document.addEventListener('click', e => {
    const acc = e.target.closest('.acc-btn');
    if (acc) {
      const box = acc.closest('.acc'); box.classList.toggle('open');
      acc.setAttribute('aria-expanded', box.classList.contains('open'));
      return;
    }
    const rev = e.target.closest('.reveal-btn');
    if (rev) {
      const box = rev.closest('.qa, .reveal-box'); box.classList.toggle('open');
      const open = box.classList.contains('open');
      rev.textContent = open ? (rev.dataset.hide || 'Hide answer') : (rev.dataset.show || 'Show model answer');
      rev.setAttribute('aria-expanded', open);
      return;
    }
    const tab = e.target.closest('[data-tab]');
    if (tab) {
      const root = tab.closest('[data-tabs]');
      root.querySelectorAll(':scope [data-tab]').forEach(b => { const on = b === tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
      root.querySelectorAll(':scope [data-panel]').forEach(p => p.classList.toggle('on', p.dataset.panel === tab.dataset.tab));
    }
  });

  /* ---------- builders used by the topic renderer ---------- */
  /** Accordion HTML. */
  VCS.acc = (title, body, open) =>
    `<div class="acc ${open ? 'open' : ''}"><button class="acc-btn" aria-expanded="${!!open}">${title}<span class="acc-btn-icon" aria-hidden="true">▼</span></button><div class="acc-body">${body}</div></div>`;

  /**
   * Interactive decision helper: yes/no questions push scores towards options.
   * @param {HTMLElement} host
   * @param {{options:string[], questions:Array<[string, number[], number[], string]>}} cfg
   *   each question: [text, scores if YES, scores if NO, reasoning]
   */
  VCS.decision = function (host, cfg) {
    const ans = cfg.questions.map(() => null);
    host.innerHTML = `<div class="matrix">
      <div><div class="sim-cap">Answer what applies to your situation</div><div class="dq-list"></div></div>
      <div><div class="sim-cap">Recommendation</div><div class="matrix-bars"></div><div class="matrix-verdict" aria-live="polite"></div></div></div>`;
    const list = host.querySelector('.dq-list');
    cfg.questions.forEach((q, i) => {
      const row = VCS.h('div', { class: 'dq' }, `<span>${q[0]}</span><span class="dq-btns">
        <button class="btn btn-sm" data-v="1" aria-pressed="false">Yes</button><button class="btn btn-sm" data-v="0" aria-pressed="false">No</button></span>`);
      row.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        const v = +b.dataset.v; ans[i] = ans[i] === v ? null : v;
        row.querySelectorAll('button').forEach(x => { const on = ans[i] === +x.dataset.v; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
        update();
      });
      list.appendChild(row);
    });
    const bars = host.querySelector('.matrix-bars'), verdict = host.querySelector('.matrix-verdict');
    function update() {
      const sc = cfg.options.map(() => 0); const reasons = [];
      cfg.questions.forEach((q, i) => {
        if (ans[i] == null) return;
        const v = ans[i] ? q[1] : q[2];
        (v || []).forEach((s, k) => { sc[k] += s; });
        reasons.push(`<li>${ans[i] ? '✅' : '❌'} <i>${q[0]}</i> — ${q[3]}</li>`);
      });
      const max = Math.max(...sc, 1), best = sc.indexOf(Math.max(...sc));
      bars.innerHTML = cfg.options.map((o, k) => `<div class="mbar ${reasons.length && k === best ? 'best' : ''}"><span>${o}</span><span class="track"><i style="width:${(Math.max(sc[k], 0) / max) * 100}%"></i></span><span class="sc">${sc[k]}</span></div>`).join('');
      verdict.innerHTML = reasons.length
        ? `<b>Best fit: ${cfg.options[best]}</b><ul class="mt-1 mb-0">${reasons.join('')}</ul>`
        : 'Answer one or more questions to see which option fits and why.';
    }
    update();
  };

  /* ---------- scroll spy + section tracking ---------- */
  /**
   * Activate pill-bar links as sections scroll into view and record
   * viewed sections in progress.
   */
  VCS.scrollSpy = function (topicId) {
    const pills = document.querySelectorAll('.pills a');
    const secs = Array.from(document.querySelectorAll('.section[id]'));
    if (!('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        const id = en.target.id;
        pills.forEach(p => p.classList.toggle('active', p.getAttribute('href') === '#' + id));
        const act = document.querySelector('.pills a.active');
        if (act) act.scrollIntoView({ block: 'nearest', inline: 'center' });
        if (topicId && en.target.dataset.letter) VCS.progress.markSection(topicId, en.target.dataset.letter);
      });
    }, { rootMargin: '-35% 0px -60% 0px' });
    secs.forEach(s => io.observe(s));
  };

  /** Fade sections in as they enter the viewport. */
  VCS.revealOnScroll = function () {
    if (VCS.reducedMotion() || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('.reveal').forEach(el => io.observe(el));
  };
})();
