/* =========================================================
   VisualCS — navigation shell
   Injects top bar, sidebar, search dialog, skip link and footer.
   Everything is generated from js/registry.js, so links work on
   file:// and GitHub Pages without fetch().
   Requires: registry.js, core.js, search.js
   ========================================================= */
(function () {
  const VCS = (window.VCS = window.VCS || {});

  /** Build the shared chrome around the page's <main class="vcs-main">. */
  function buildShell() {
    const page = document.body.dataset.page || 'topic';
    const current = document.body.dataset.topic || null;
    const { h } = VCS;
    const L = k => (VCS.i18n ? VCS.i18n.t(k) : k);

    const skip = h('a', { class: 'skip-link', href: '#main' }, 'Skip to content');
    const top = h('header', { class: 'vcs-top' }, `
      <button class="icon-btn vcs-menu-btn" aria-label="Open topic menu" data-act="menu">☰</button>
      <a class="vcs-brand" href="${VCS.url('index.html')}" aria-label="VisualCS home"><span class="vcs-logo" aria-hidden="true">V</span><span>Visual<b>CS</b></span></a>
      <nav class="vcs-top-links" aria-label="Site">
        <a href="${VCS.url('index.html')}" class="${page === 'home' ? 'active' : ''}">${L('Library')}</a>
        <a href="${VCS.url('semesters.html')}" class="${page === 'semesters' ? 'active' : ''}">${L('Semesters')}</a>
        <a href="${VCS.url('concept-map.html')}" class="${page === 'map' ? 'active' : ''}">${L('Concept Map')}</a>
        <a href="${VCS.url('glossary.html')}" class="${page === 'glossary' ? 'active' : ''}">${L('Glossary')}</a>
        <a href="${VCS.url('mock-exam.html')}" class="${page === 'mock' ? 'active' : ''}">${L('Mock Exam')}</a>
        <a href="${VCS.url('cheatsheets.html')}" class="${page === 'cheats' ? 'active' : ''}">${L('Cheat Sheets')}</a>
        <a href="${VCS.url('dashboard.html')}" class="${page === 'dashboard' ? 'active' : ''}">${L('Dashboard')}</a>
      </nav>
      <div class="vcs-top-spacer"></div>
      <button class="vcs-search-btn" data-act="search" aria-label="Search topics (Ctrl+K)"><span aria-hidden="true">🔎</span><span class="lbl">${L('Search topics…')}</span><kbd>Ctrl K</kbd></button>
      <select class="vcs-lang" aria-label="Language" data-act-change="lang">
        <option value="en">EN</option><option value="si">සිං</option><option value="ta">தமி</option>
      </select>
      <a class="vcs-ring" href="${VCS.url('dashboard.html')}" title="Overall progress — open dashboard" aria-label="Overall progress"></a>
      <button class="icon-btn" data-act="theme" aria-label="Toggle light or dark mode" title="Toggle theme">◐</button>
    `);

    const side = h('aside', { class: 'vcs-side', 'aria-label': 'Topic navigation' });
    const overlay = h('div', { class: 'vcs-overlay', 'data-act': 'menu' });
    const search = h('div', { class: 'vcs-search', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Search topics' }, `
      <div class="vcs-search-box">
        <input type="search" placeholder="Search topics, terms, algorithms… (e.g. offset, entropy, join)" aria-label="Search">
        <div class="vcs-search-results" role="listbox"></div>
      </div>`);
    const tip = h('div', { class: 'tip', role: 'tooltip' });

    document.body.prepend(skip, top, side, overlay);
    document.body.append(search, tip);
    VCS.tipEl = tip;

    const lang = top.querySelector('.vcs-lang');
    lang.value = VCS.store.get('lang', 'en');
    lang.addEventListener('change', () => { VCS.store.set('lang', lang.value, true); location.reload(); });

    function renderRing() {
      const n = VCS.progress.done().length, total = VCS.topics.length;
      const pct = total ? n / total : 0, r = 13, c = 2 * Math.PI * r;
      top.querySelector('.vcs-ring').innerHTML = `<svg viewBox="0 0 34 34" width="34" height="34" aria-hidden="true">
        <circle cx="17" cy="17" r="${r}" fill="none" stroke="var(--surface-3)" stroke-width="4"/>
        <circle cx="17" cy="17" r="${r}" fill="none" stroke="var(--tp)" stroke-width="4" stroke-linecap="round"
          stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - pct)}" transform="rotate(-90 17 17)"/>
        <text x="17" y="21" text-anchor="middle" font-size="10" font-weight="800" fill="var(--text)">${Math.round(pct * 100)}</text></svg>`;
    }

    function renderSide() {
      const done = VCS.progress.done();
      const bms = VCS.progress.bookmarks();
      const collapsed = VCS.store.get('collapsed', []);
      const total = VCS.topics.length;
      let html = `<div class="vcs-side-progress"><strong>${done.length}/${total}</strong> ${L('topics completed')}
        <div class="meter mt-1"><i style="width:${(done.length / total) * 100}%"></i></div></div>`;
      for (const c of VCS.categories) {
        const items = VCS.topics.filter(t => t.cat === c.id);
        const holdsCurrent = current && VCS.topicById[current] && VCS.topicById[current].cat === c.id;
        const isCol = collapsed.includes(c.id) && !holdsCurrent;
        html += `<div class="vcs-cat ${isCol ? 'collapsed' : ''}" data-cat="${c.id}">
          <button data-act="cat" aria-expanded="${!isCol}"><span class="vcs-cat-dot" style="background:${c.color}"></span>${L(c.name)}<span class="chev" aria-hidden="true">▾</span></button><ul>`;
        for (const t of items) {
          const st = done.includes(t.id) ? '<span class="st st-done" title="Completed" aria-label="completed">✔</span>'
            : bms.includes(t.id) ? '<span class="st st-mark" title="Bookmarked" aria-label="bookmarked">★</span>' : '';
          html += `<li><a href="${VCS.url(t.path)}" class="${t.id === current ? 'active' : ''}" ${t.id === current ? 'aria-current="page"' : ''}><span aria-hidden="true">${t.icon}</span><span>${t.title}</span>${st}</a></li>`;
        }
        html += '</ul></div>';
      }
      side.innerHTML = html;
      const act = side.querySelector('a.active');
      if (act && !renderSide.scrolled) { renderSide.scrolled = true; act.scrollIntoView({ block: 'center' }); }
      renderRing();
    }
    renderSide();
    window.addEventListener('vcs:progress', renderSide);

    // ---- search dialog ----
    const input = search.querySelector('input');
    const results = search.querySelector('.vcs-search-results');
    let sel = 0;
    function renderResults() {
      const list = VCS.search(input.value).slice(0, 12);
      sel = Math.min(sel, Math.max(0, list.length - 1));
      results.innerHTML = list.length ? list.map((t, i) => `
        <a href="${VCS.url(t.path)}" class="${i === sel ? 'sel' : ''}" role="option" aria-selected="${i === sel}">
          <span class="ico" style="background:${t.tp}22" aria-hidden="true">${t.icon}</span>
          <span><b>${t.title}</b><br><span class="meta">${VCS.catById[t.cat].name} · ${t.level} · ${t.summary}</span></span></a>`).join('')
        : '<div class="vcs-search-empty">No topic matches. Try a term like "partition", "gini" or "join".</div>';
    }
    function openSearch() { search.classList.add('open'); input.value = ''; sel = 0; renderResults(); setTimeout(() => input.focus(), 10); }
    function closeSearch() { search.classList.remove('open'); }
    VCS.openSearch = openSearch;
    input.addEventListener('input', () => { sel = 0; renderResults(); });
    input.addEventListener('keydown', e => {
      const links = results.querySelectorAll('a');
      if (e.key === 'ArrowDown') { sel = Math.min(sel + 1, links.length - 1); renderResults(); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { sel = Math.max(sel - 1, 0); renderResults(); e.preventDefault(); }
      else if (e.key === 'Enter' && links[sel]) { location.href = links[sel].href; }
      else if (e.key === 'Escape') closeSearch();
    });
    search.addEventListener('click', e => { if (e.target === search) closeSearch(); });

    document.addEventListener('keydown', e => {
      const typing = /input|textarea|select/i.test(e.target.tagName || '') || e.target.isContentEditable;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openSearch(); }
      else if (e.key === '/' && !typing) { e.preventDefault(); openSearch(); }
      else if (e.key === 'Escape') { closeSearch(); document.body.classList.remove('side-open'); }
    });

    document.addEventListener('click', e => {
      const a = e.target.closest('[data-act]');
      if (!a) return;
      const act = a.dataset.act;
      if (act === 'menu') document.body.classList.toggle('side-open');
      else if (act === 'search') openSearch();
      else if (act === 'theme') VCS.theme.toggle();
      else if (act === 'cat') {
        const box = a.parentElement; box.classList.toggle('collapsed');
        a.setAttribute('aria-expanded', !box.classList.contains('collapsed'));
        const col = VCS.store.get('collapsed', []); const id = box.dataset.cat;
        const i = col.indexOf(id); if (i >= 0) col.splice(i, 1); else col.push(id);
        VCS.store.set('collapsed', col, true);
      }
    });
    side.addEventListener('click', e => { if (e.target.closest('a')) document.body.classList.remove('side-open'); });

    // ---- footer ----
    const wrap = document.querySelector('.vcs-main .wrap');
    if (wrap && !wrap.querySelector('.site-foot')) {
      wrap.append(h('footer', { class: 'site-foot no-print' }, `
        <span>VisualCS — an open, offline-first visual textbook. Code MIT · content CC BY-SA 4.0.</span>
        <span><a href="${VCS.url('index.html')}">Library</a> · <a href="${VCS.url('concept-map.html')}">Concept map</a> ·
        <a href="${VCS.url('glossary.html')}">Glossary</a> · <a href="${VCS.url('about.html')}">About & contribute</a> · Press <kbd>/</kbd> to search</span>`));
    }
    const main = document.querySelector('.vcs-main');
    if (main && !main.id) main.id = 'main';
    if (VCS.i18n) VCS.i18n.apply(document);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', buildShell);
  else buildShell();
})();
