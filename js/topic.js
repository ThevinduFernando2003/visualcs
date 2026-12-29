/* =========================================================
   VisualCS — topic page renderer (Sections A → M)
   A topic page = registry entry + js/content/<id>.js (text, exam
   material, quiz) + js/viz/<id>.js (Section D simulation).
   This file turns them into the full 13-section page.
   ========================================================= */
(function () {
  const VCS = (window.VCS = window.VCS || {});

  const SECTIONS = [
    ['A', 'a-overview', 'Understand it in 30 seconds', 'The big picture in everyday language.'],
    ['B', 'b-analogy', 'Real-world analogy', 'A familiar picture — and exactly where it stops being accurate.'],
    ['C', 'c-architecture', 'Visual architecture / model', 'Hover or tap any component to see what it does, what enters and what leaves.'],
    ['D', 'd-simulation', 'Interactive simulation: how it actually works', 'Play it, step through it, break it. Every movement is a real internal operation.'],
    ['E', 'e-mechanism', 'Step-by-step working mechanism', 'Each stage is synced with the simulation — click a stage to jump there.'],
    ['F', 'f-terminology', 'Key components & terminology', 'Every term you must be able to define, with an exam-level deep dive.'],
    ['G', 'g-example', 'Complete worked example', 'Real data, every intermediate step, every calculation.'],
    ['H', 'h-comparison', 'Comparison with similar concepts', 'What is similar, what is different, why — and when to choose which.'],
    ['I', 'i-pros-cons', 'Advantages, disadvantages, limitations & applications', 'Including when NOT to use it.'],
    ['J', 'j-exam', 'Exam preparation', 'Definitions, model answers and how marks are awarded.'],
    ['K', 'k-practice', 'Practice & self-assessment', 'Instant feedback that explains why — for every option.'],
    ['L', 'l-explain', 'Explain it to someone else', 'The fastest test of real understanding.'],
    ['M', 'm-summary', 'Common mistakes & one-page summary', 'Misconceptions to avoid, then everything on one screen.']
  ];
  VCS.SECTIONS = SECTIONS;

  const L = k => (VCS.i18n ? VCS.i18n.t(k) : k);
  const list = arr => (arr || []).map(x => `<li>${x}</li>`).join('');

  /** Section shell HTML. */
  function sec(letter, id, title, sub, body) {
    return `<section class="section" id="${id}" data-letter="${letter}" aria-labelledby="${id}-h">
      <div class="sec-head"><div class="sec-letter" aria-hidden="true">${letter}</div>
      <div><h2 id="${id}-h">${L(title)}</h2><p>${L(sub)}</p></div></div>${body}</section>`;
  }

  /* ---------------- individual sections ---------------- */
  function secA(t, A) {
    const cards = [
      ['🧩', 'What is it?', A.what], ['🕰️', 'Why was it created?', A.why], ['🎯', 'What problem does it solve?', A.problem],
      ['🌍', 'Where is it used?', A.where], ['⚙️', 'What happens when it runs?', A.happens]
    ];
    const pre = (t.prereq || []).map(p => VCS.topicById[p]).filter(Boolean);
    return `<div class="a-grid">${cards.map(c => `<div class="a-card"><div class="a-q"><span aria-hidden="true">${c[0]}</span>${L(c[1])}</div><p>${c[2]}</p></div>`).join('')}
      <div class="a-card model"><div class="a-q"><span aria-hidden="true">🧠</span>${L('Mental model')}</div><p>${A.model}</p></div></div>
      <div class="grid g-2 mt-3">
        <div class="card"><div class="card-title">🎓 ${L("You'll be able to…")}</div><ul class="mb-0">${list(A.outcomes)}</ul></div>
        <div class="card"><div class="card-title">🧱 ${L('Prerequisites')}</div>
          ${pre.length ? `<div class="row">${pre.map(p => `<a class="chip tp" href="${VCS.url(p.path)}">${p.icon} ${p.title}</a>`).join('')}</div>` : '<p class="muted mb-0">None — this is a starting point. Basic programming knowledge helps.</p>'}
          ${A.prior ? `<p class="mt-2 mb-0 muted">${A.prior}</p>` : ''}</div></div>`;
  }

  function secB(B) {
    const col = (items, cls, title) => `<div class="analogy-col ${cls}"><h3>${title}</h3>${items.map(i => `<div class="analogy-item"><span class="ai" aria-hidden="true">${i[0]}</span><div><b>${i[1]}</b><span>${i[2]}</span></div></div>`).join('')}</div>`;
    return `<p class="lead">${B.story}</p>
      ${B.svg ? `<div class="diagram-wrap mb-2">${B.svg}</div>` : ''}
      <div class="analogy">${col(B.life, 'life', '🏙️ ' + B.title)}<div class="analogy-arrow" aria-hidden="true">⇄</div>${col(B.tech, 'tech', '💻 ' + L('The real system'))}</div>
      <h3 class="sub-h">${L('Mapping table')}</h3>
      <div class="table-wrap"><table class="map"><thead><tr><th>${L('Analogy element')}</th><th>${L('Real technical component')}</th><th>${L('Where the analogy breaks down')}</th></tr></thead>
      <tbody>${B.map.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</tbody></table></div>
      <div class="callout"><b>🔍 ${L('In reality…')}</b> ${B.reality}</div>`;
  }

  function secC(C) {
    return `${C.intro ? `<p class="lead">${C.intro}</p>` : ''}
      ${C.math ? `<div class="math-panel">${C.math}</div>` : ''}
      ${C.diagram ? `<div class="diagram-wrap" id="c-diagram"></div>
      <div class="legend">${(C.legend || []).map(l => `<span><i style="background:${VCS.color(l[0])}"></i>${l[1]}</span>`).join('')}</div>
      <div class="info-panel" id="c-info" aria-live="polite">👆 Hover, tap or focus (Tab) a component to see <b>what it does</b>, <b>what enters</b> and <b>what leaves</b>.</div>
      <p class="sr-only">Diagram described in words: ${C.diagram.desc || ''}</p>` : ''}
      ${C.notes ? `<div class="mt-2">${C.notes}</div>` : ''}`;
  }

  function secD(D) {
    return `${D.intro ? `<p class="lead">${D.intro}</p>` : ''}
      <div class="sim" id="sim"><div class="sim-tools" id="sim-tools"></div><div class="sim-stage" id="sim-stage"></div><div id="sim-below"></div><div id="sim-ctrl"></div></div>
      ${D.whatif ? `<div class="callout warn mt-2"><b>🧪 What if…?</b> ${D.whatif}</div>` : ''}
      ${D.reality ? `<div class="callout"><b>🔍 In reality…</b> ${D.reality}</div>` : ''}`;
  }

  function secE(E) {
    return `<div class="stages">${E.map((s, i) => `<div class="stage" data-stage="${i}">
      <button class="stage-head" aria-label="Stage ${i + 1}: ${VCS.esc(s[0])} — jump simulation to this stage"><span class="stage-num">${i + 1}</span><h3>${s[0]}</h3><span class="jump no-print">▶ jump to step</span></button>
      <div class="stage-grid">
        <div><span class="k">${L('What happens')}</span>${s[1]}</div><div><span class="k">${L('Why')}</span>${s[2]}</div><div><span class="k">${L('Responsible component')}</span>${s[3]}</div>
        <div><span class="k">${L('Input')}</span>${s[4]}</div><div><span class="k">${L('Output')}</span>${s[5]}</div><div><span class="k">${L('What happens next')}</span>${s[6]}</div>
      </div></div>`).join('')}</div>`;
  }

  function secF(F) {
    return `<div class="terms">${F.map(f => `<article class="term-card" id="term-${f.term.toLowerCase().replace(/[^a-z0-9]+/g, '-')}">
      <h3>${f.term}${VCS.i18n ? VCS.i18n.termBadge(f.term) : ''}</h3><div class="def">${f.def}</div>
      <dl><div><dt>${L('Purpose')}</dt><dd>${f.purpose}</dd></div><div><dt>${L('How it works')}</dt><dd>${f.how}</dd></div>
      <div><dt>${L('Real example')}</dt><dd>${f.example}</dd></div>${f.related ? `<div><dt>${L('Related terms')}</dt><dd>${f.related}</dd></div>` : ''}</dl>
      ${VCS.acc('🎓 ' + L('Deep dive for exams'), f.deep)}</article>`).join('')}</div>`;
  }

  function secG(G) {
    return `${G.intro ? `<p class="lead">${G.intro}</p>` : ''}<div class="worked">${G.steps.map((s, i) => `<div class="wstep"><div class="wstep-n">${i + 1}</div><div class="wstep-body"><h3>${s[0]}</h3>${s[1]}</div></div>`).join('')}</div>
      <div class="result-box mt-3"><h3>✅ ${L('Final result')}</h3>${G.result}</div>
      ${G.interpret ? `<div class="callout mt-2"><b>💡 ${L('Interpretation')}</b> ${G.interpret}</div>` : ''}
      ${G.tryit ? `<div class="qa reveal-box mt-3"><div class="qa-q"><span class="marks">${L('Try it yourself')}</span><p>${G.tryit[0]}</p><button class="btn btn-sm reveal-btn" aria-expanded="false">Show model answer</button></div><div class="qa-answer">${G.tryit[1]}</div></div>` : ''}`;
  }

  function secH(H) {
    return `${H.intro ? `<p class="lead">${H.intro}</p>` : ''}
      ${(H.tables || []).map(t => `<h3 class="sub-h">${t.title}</h3><div class="table-wrap"><table class="cmp"><thead><tr>${t.head.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${t.rows.map(r => `<tr>${r.map((c, k) => (k ? `<td>${c}</td>` : `<td><b>${c}</b></td>`)).join('')}</tr>`).join('')}</tbody></table></div>`).join('')}
      ${H.visual ? `<h3 class="sub-h">${L('Side-by-side')}</h3>${H.visual}` : ''}
      ${H.choose ? `<h3 class="sub-h">🧭 ${L('Which should I choose?')}</h3><div id="h-decision"></div>` : ''}`;
  }

  function secI(I) {
    const p = (cls, icon, title, arr) => `<div class="panel ${cls}"><h3>${icon} ${L(title)}</h3><ul>${arr.map(x => `<li><b>${x[0]}</b>${x[1]}</li>`).join('')}</ul></div>`;
    return `<div class="panels">${p('adv', '✅', 'Advantages', I.adv)}${p('dis', '⛔', 'Disadvantages', I.dis)}${p('lim', '⚠️', 'Limitations — when NOT to use it', I.lim)}${p('app', '🏭', 'Real-world industry usage', I.apps)}</div>`;
  }

  /** A structured 10-mark essay answer built from the topic's own sections (used when an essay has no hand-written answer). */
  function essay(c) {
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
  }

  function secJ(id, J, c) {
    const qa = (arr, marks) => arr.map(x => `<div class="qa"><div class="qa-q"><span class="marks">${marks}</span><p>${x[0]}</p><button class="btn btn-sm reveal-btn" aria-expanded="false">Show model answer</button></div><div class="qa-answer">${x[1] || (c ? essay(c) : '')}</div></div>`).join('');
    const tabs = [['two', '2-mark', J.two, '2 marks'], ['five', '5-mark', J.five, '5 marks'], ['ten', '10-mark essays', J.ten, '10 marks'], ['cmp', 'Comparison', J.compare, 'Compare'], ['num', 'Numerical / practical', J.numerical, 'Practical']]
      .filter(t => t[2] && t[2].length);
    const kwKey = 'kw:' + id; const ticked = VCS.store.get(kwKey, []);
    return `<h3 class="sub-h">📌 ${L('High-yield definitions')}</h3><div class="defs">${J.defs.map(d => `<div class="def-item"><b>${d[0]}:</b> ${d[1]}</div>`).join('')}</div>
      <div data-tabs><div class="exam-tabs" role="tablist">${tabs.map((t, i) => `<button role="tab" data-tab="${t[0]}" class="${i ? '' : 'on'}" aria-selected="${!i}">${t[1]} (${t[2].length})</button>`).join('')}</div>
      ${tabs.map((t, i) => `<div class="tab-panel ${i ? '' : 'on'}" data-panel="${t[0]}" role="tabpanel">${qa(t[2], t[3])}</div>`).join('')}</div>
      <div class="grid g-2 mt-3"><div class="card tint"><div class="card-title">🏅 ${L('How marks are awarded')}</div>${J.marks}</div>
      <div class="card"><div class="card-title">🔑 ${L('Keywords that must appear in your answer')}</div>
      <div class="kw-list" data-key="${kwKey}">${J.keywords.map((k, i) => `<label class="check-item ${ticked.includes(i) ? 'done' : ''}"><input type="checkbox" data-i="${i}" ${ticked.includes(i) ? 'checked' : ''}><span>${k}</span></label>`).join('')}</div></div></div>`;
  }

  function secL(id, Lx) {
    const saved = VCS.store.get('explain:' + id, '');
    return `<div class="callout"><b>🗣️ ${L('Scenario')}:</b> ${Lx.scenario}</div>
      <label class="sim-cap" for="explain-box">${L('Your explanation (saved on this device)')}</label>
      <textarea id="explain-box" class="explain-box" rows="7" placeholder="Write as if you are talking to them. Use the key terms, but explain each one.">${VCS.esc(saved)}</textarea>
      <div class="row mt-1"><span class="faint" id="explain-count"></span></div>
      <div class="qa reveal-box mt-2"><div class="qa-q"><span class="marks">${L('Model')}</span><p>${L('Compare with a model explanation and tick what you covered')}</p><button class="btn btn-sm reveal-btn" aria-expanded="false" data-show="Reveal model explanation">Reveal model explanation</button></div>
      <div class="qa-answer">${Lx.model}<h4>${L('Self-check: did you mention…')}</h4>${Lx.checklist.map(c => `<label class="check-item"><input type="checkbox"><span>${c}</span></label>`).join('')}</div></div>`;
  }

  /** Cheat-sheet card (also used by cheatsheets.html). */
  VCS.renderSheet = function (t, c) {
    const M = c.M.sheet;
    return `<div class="sheet" style="--tp:${t.tp};--ts:${t.ts}">
      <div class="sheet-head"><span class="sheet-ico" aria-hidden="true">${t.icon}</span><div><h3>${t.title}</h3><span class="faint">${VCS.catById[t.cat].name} · ${t.level}</span></div></div>
      <p><b>Definition.</b> ${M.def}</p>
      <div class="calc">${M.flow}</div>
      <div class="grid g-2"><div><b>5 key points</b><ol class="mb-0">${list(M.points)}</ol></div>
      <div><b>Must-use keywords</b><div class="row mt-1">${M.keywords.map(k => `<mark class="kw">${k}</mark>`).join(' ')}</div>
      ${M.formula ? `<p class="mt-2 mb-0"><b>Key formula.</b> <span class="mono">${M.formula}</span></p>` : ''}</div></div></div>`;
  };

  function secM(t, M) {
    const rel = (t.related || []).map(r => VCS.topicById[r]).filter(Boolean);
    return `<div class="myths">${M.myths.map(m => `<div class="myth"><div class="myth-wrong"><span aria-hidden="true">❌</span><div><small>${L('Wrong belief')}</small>${m[0]}</div></div>
      <div class="myth-right"><span aria-hidden="true">✅</span><div><small>${L('Correct understanding')}</small>${m[1]}</div></div><div class="myth-why">${m[2]}</div></div>`).join('')}</div>
      <h3 class="sub-h">🗒️ ${L('One-page cheat sheet')}</h3>${VCS.renderSheet(t, VCS.page)}
      <h3 class="sub-h">🧭 ${L('Where next?')}</h3>
      <div class="conn-flow">${(t.prereq || []).map(p => VCS.topicById[p]).filter(Boolean).map(p => `<a href="${VCS.url(p.path)}">${p.icon} ${p.title}</a><span class="arrow">→</span>`).join('')}<span class="cur">${t.icon} ${t.title}</span>${rel.map(r => `<span class="arrow">→</span><a href="${VCS.url(r.path)}">${r.icon} ${r.title}</a>`).join('')}</div>${secLinks(t)}`;
  }

  /** Cross-subject connections and further reading. */
  function secLinks(t) {
    const where = id => { const p = VCS.placeOf(id).home; return p ? `${p.subject.name} › ${p.area.name}` : ''; };
    const conns = (VCS.connections || []).filter(c => c[0] === t.id || c[1] === t.id).map(c => VCS.topicById[c[0] === t.id ? c[1] : c[0]] && [VCS.topicById[c[0] === t.id ? c[1] : c[0]], c[2]]).filter(Boolean);
    const also = VCS.placeOf(t.id).also;
    const read = VCS.readingFor ? VCS.readingFor(t.id) : [];
    let html = '';
    if (conns.length || also.length) {
      html += `<h3 class="sub-h">🔗 ${L('Connections across subjects')}</h3>`;
      if (also.length) html += `<p class="muted">Also studied in: ${also.map(a => `<a class="chip" href="${VCS.url('subjects.html')}#${a.subject.id}">${a.subject.icon} ${a.subject.name} › ${a.area.name}</a>`).join(' ')}</p>`;
      if (conns.length) html += `<ul class="conn-list">${conns.map(([o, why]) => `<li><a href="${VCS.url(o.path)}"><b>${o.icon} ${o.title}</b></a> <span class="faint">(${where(o.id)})</span><br>${why}</li>`).join('')}</ul>`;
    }
    if (read.length) html += `<h3 class="sub-h">📚 ${L('Further reading')}</h3><ul class="read-list">${read.map(r => `<li><a href="${r[1]}" target="_blank" rel="noopener">${r[0]}</a> <span class="faint">↗</span></li>`).join('')}</ul>`;
    return html;
  }

  /* ---------------- page assembly ---------------- */
  /**
   * Render the topic page into <div id="topic">.
   * @param {string} id registry id (content must be loaded via js/content/<id>.js)
   */
  VCS.renderTopic = function (id) {
    const t = VCS.topicById[id];
    const c = VCS.content[id];
    const root = document.getElementById('topic');
    if (!t || !c || !root) { if (root) root.innerHTML = '<div class="empty">Topic content failed to load.</div>'; return; }
    VCS.page = c;
    const G = typeof c.G === 'function' ? c.G() : c.G;
    c.Gr = G;
    document.body.style.setProperty('--tp', t.tp);
    document.body.style.setProperty('--ts', t.ts);
    const cat = VCS.catById[t.cat];
    const nb = VCS.neighbours(id);
    const home = VCS.placeOf ? VCS.placeOf(id).home : null;
    const bm = VCS.progress.isBookmarked(id), dn = VCS.progress.isDone(id);

    root.innerHTML = `
      <header class="hero">
        <div class="crumbs"><a href="${VCS.url('index.html')}">Library</a> › ${home ? `<a href="${VCS.url('subjects.html')}#${home.subject.id}">${L(home.subject.name)}</a> › <a href="${VCS.url('subjects.html')}#${home.subject.id}-${home.area.id}">${L(home.area.name)}</a>` : `<a href="${VCS.url('index.html')}#cat-${cat.id}">${L(cat.name)}</a>`} › ${t.title}</div>
        <h1>${t.icon} ${t.title}</h1>
        <p class="tagline">${c.tagline}</p>
        <div class="row"><span class="chip">${home ? home.subject.icon + ' ' + L(home.subject.name) + ' › ' + L(home.area.name) : cat.icon + ' ' + L(cat.name)}</span><span class="chip">📶 ${L(t.level)}</span><span class="chip">⏱ ${t.minutes} min</span>
          ${(t.prereq || []).map(p => VCS.topicById[p]).filter(Boolean).map(p => `<a class="chip" href="${VCS.url(p.path)}">needs: ${p.title}</a>`).join('')}</div>
        <div class="topic-actions">
          <button class="btn ${bm ? 'on' : ''}" data-t="bm" aria-pressed="${bm}">${bm ? '★ Bookmarked' : '☆ Bookmark'}</button>
          <button class="btn ${dn ? 'on' : ''}" data-t="done" aria-pressed="${dn}">${dn ? '✔ Completed' : '○ Mark as complete'}</button>
          <a class="btn" href="#d-simulation">▶ Jump to simulation</a><a class="btn" href="#k-practice">✎ Take the quiz</a>
          <button class="btn" data-t="print">🖨 Print revision notes</button>
        </div>
      </header>
      <nav class="pills" aria-label="Sections">${SECTIONS.map(s => `<a href="#${s[1]}"><b>${s[0]}</b>${L(s[2]).split(':')[0]}</a>`).join('')}</nav>
      ${sec('A', ...SECTIONS[0].slice(1), secA(t, c.A))}
      ${sec('B', ...SECTIONS[1].slice(1), secB(c.B))}
      ${sec('C', ...SECTIONS[2].slice(1), secC(c.C))}
      ${sec('D', ...SECTIONS[3].slice(1), secD(c.D))}
      ${sec('E', ...SECTIONS[4].slice(1), secE(c.E))}
      ${sec('F', ...SECTIONS[5].slice(1), secF(c.F))}
      ${sec('G', ...SECTIONS[6].slice(1), secG(G))}
      ${sec('H', ...SECTIONS[7].slice(1), secH(c.H))}
      ${sec('I', ...SECTIONS[8].slice(1), secI(c.I))}
      ${sec('J', ...SECTIONS[9].slice(1), secJ(id, c.J, c))}
      ${sec('K', ...SECTIONS[10].slice(1), '<div id="quiz"></div>')}
      ${sec('L', ...SECTIONS[11].slice(1), secL(id, c.L))}
      ${sec('M', ...SECTIONS[12].slice(1), secM(t, c.M))}
      <nav class="prevnext" aria-label="Previous and next topic">
        ${nb.prev ? `<a href="${VCS.url(nb.prev.path)}"><small>← Previous</small><b>${nb.prev.icon} ${nb.prev.title}</b></a>` : '<span></span>'}
        ${nb.next ? `<a class="next" href="${VCS.url(nb.next.path)}"><small>Next →</small><b>${nb.next.icon} ${nb.next.title}</b></a>` : '<span></span>'}
      </nav>`;

    // hero actions
    root.querySelector('.topic-actions').addEventListener('click', e => {
      const b = e.target.closest('[data-t]'); if (!b) return;
      if (b.dataset.t === 'bm') { const on = VCS.progress.toggleBookmark(id); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.textContent = on ? '★ Bookmarked' : '☆ Bookmark'; }
      if (b.dataset.t === 'done') { const on = VCS.progress.toggleDone(id); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.textContent = on ? '✔ Completed' : '○ Mark as complete'; }
      if (b.dataset.t === 'print') window.print();
    });

    // C: static architecture diagram
    if (c.C.diagram) {
      const info = document.getElementById('c-info');
      new VCS.Flow(document.getElementById('c-diagram'), c.C.diagram, { onSelect: (n, html) => { info.innerHTML = html; } });
    }

    // D: simulation + E sync
    const builder = VCS.sims[id];
    const stageEls = Array.from(root.querySelectorAll('.stage'));
    if (builder) {
      const kit = {
        stage: document.getElementById('sim-stage'),
        tools: document.getElementById('sim-tools'),
        below: document.getElementById('sim-below'),
        h: VCS.h, plot: VCS.plot,
        /** Show component details below the stage (used when a node is clicked). */
        info: html => {
          let el = document.getElementById('sim-info');
          if (!el) { el = VCS.h('div', { class: 'info-panel', id: 'sim-info', 'aria-live': 'polite', style: 'margin:.6rem .9rem' }); kit.below.prepend(el); }
          el.innerHTML = html;
        },
        setFrames: (f, keep) => kit.stepper && kit.stepper.setFrames(f, keep),
        goTo: i => kit.stepper && kit.stepper.goTo(i, false),
        rerender: () => kit.stepper && kit.stepper.goTo(kit.stepper.i, false),
        /** Add a labelled button to the sim toolbar. */
        button(label, fn, cls) { const b = VCS.h('button', { class: 'btn btn-sm ' + (cls || '') }, label); b.addEventListener('click', fn); kit.tools.appendChild(b); return b; },
        /** Add a toolbar caption. */
        caption(text) { const el = VCS.h('span', { class: 'lbl' }, text); kit.tools.appendChild(el); return el; },
        /** Add a slider row into a container; returns the input. */
        slider(host, name, min, max, step, val, fn, fmt) {
          const row = VCS.h('div', { class: 'slider-row' }, `<label>${name}</label><input type="range" min="${min}" max="${max}" step="${step}" value="${val}" aria-label="${VCS.esc(name.replace(/<[^>]+>/g, ''))}"><output>${fmt ? fmt(val) : val}</output>`);
          const inp = row.querySelector('input'), out = row.querySelector('output');
          inp.addEventListener('input', () => { out.textContent = fmt ? fmt(+inp.value) : inp.value; fn(+inp.value); });
          host.appendChild(row); return inp;
        }
      };
      const sim = builder(kit);
      const stepper = new VCS.Stepper({
        host: document.getElementById('sim-ctrl'), root: document.getElementById('sim'),
        frames: sim.frames, render: sim.render, stageNames: c.E.map(s => s[0])
      });
      kit.stepper = stepper;
      stepper.on((i, f) => {
        stageEls.forEach(el => { const s = +el.dataset.stage; el.classList.toggle('active', s === f.s); el.classList.toggle('done', f.s != null && s < f.s); });
      });
      stepper.goTo(0, false);
      stageEls.forEach(el => el.querySelector('.stage-head').addEventListener('click', () => {
        stepper.pause(); stepper.goTo(stepper.frameOfStage(+el.dataset.stage), false);
        document.getElementById('d-simulation').scrollIntoView({ behavior: VCS.reducedMotion() ? 'auto' : 'smooth' });
      }));
      window.addEventListener('vcs:theme', () => { if (sim.onTheme) sim.onTheme(); stepper.goTo(stepper.i, false); });
    } else {
      document.getElementById('sim-stage').innerHTML = '<div class="empty">Simulation script not loaded.</div>';
    }

    // H: decision helper
    if (c.H.choose) VCS.decision(document.getElementById('h-decision'), c.H.choose);

    // J: keyword checklist persistence
    root.querySelectorAll('.kw-list').forEach(box => box.addEventListener('change', () => {
      const ticked = Array.from(box.querySelectorAll('input')).map((x, i) => (x.checked ? i : -1)).filter(i => i >= 0);
      box.querySelectorAll('.check-item').forEach((l, i) => l.classList.toggle('done', ticked.includes(i)));
      VCS.store.set(box.dataset.key, ticked, true);
    }));
    root.addEventListener('change', e => { const ci = e.target.closest('.reveal-box .check-item input'); if (ci) ci.parentElement.classList.toggle('done', ci.checked); });

    // K: quiz
    VCS.quiz(document.getElementById('quiz'), id, c.K);

    // L: autosave explanation
    const box = document.getElementById('explain-box'), cnt = document.getElementById('explain-count');
    const count = () => { const n = box.value.trim() ? box.value.trim().split(/\s+/).length : 0; cnt.textContent = `${n} words · saved locally`; };
    let tm; box.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(() => VCS.store.set('explain:' + id, box.value, true), 300); count(); }); count();

    VCS.progress.visit(id);
    VCS.scrollSpy(id);
    VCS.revealOnScroll();
    if (VCS.i18n) VCS.i18n.apply(root);
    if (location.hash) { const target = document.querySelector(location.hash); if (target) setTimeout(() => target.scrollIntoView(), 60); }
  };

  // auto-render when the page declares its topic
  function boot() { const id = document.body.dataset.topic; if (id && document.getElementById('topic')) VCS.renderTopic(id); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
