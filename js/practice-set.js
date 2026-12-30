/* =========================================================
   VisualCS — practice sets (teacher mode)
   A teacher picks topics and individual questions and gets a link.
   The whole set lives in the URL hash (#s=…), so nothing is sent to
   a server: the link IS the set. Learners open it, answer, and copy a
   result summary to send back.

   Link format (version 1): base64url(UTF-8 JSON)
     { v:1, n:title, m:minutes (0 = untimed), f:0 instant feedback | 1 after submit,
       s:0|1 shuffle, t:[[topicId, [[k, h], …], [[marks, i, h], …]], …] }
   k / i index a topic's quiz (K) or written list (J.two / five / ten for marks 2 / 5 / 10);
   h is a 4-character fingerprint of the question text, so a link keeps
   working when questions are reordered and reports questions that changed.
   ========================================================= */
(function () {
  const VCS = (window.VCS = window.VCS || {});
  const WRITTEN = { 2: 'two', 5: 'five', 10: 'ten' };
  const LIMITS = { title: 120, topics: 60, questions: 200 };

  /** FNV-1a fingerprint of a question, 4 base-36 characters. */
  function fp(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return ((h >>> 0) % 1679616).toString(36).padStart(4, '0'); }
  const fpQuiz = q => fp(q.t + '|' + q.q);
  const fpWritten = w => fp('w|' + w[0]);

  function b64urlEncode(str) { const bytes = new TextEncoder().encode(str); let bin = ''; bytes.forEach(b => { bin += String.fromCharCode(b); }); return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function b64urlDecode(s) { const b = s.replace(/-/g, '+').replace(/_/g, '/'); const bin = atob(b + '==='.slice((b.length + 3) % 4)); return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(bin, c => c.charCodeAt(0))); }

  /** Build the link payload from a plain description. */
  function encode(set) {
    const obj = { v: 1, n: String(set.title || '').slice(0, LIMITS.title), m: set.minutes | 0, f: set.feedback === 'end' ? 1 : 0, s: set.shuffle ? 1 : 0, t: set.topics.map(t => [t.id, t.quiz.map(k => [k, fpQuiz(VCS.content[t.id].K[k])]), (t.written || []).map(([marks, i]) => [marks, i, fpWritten(VCS.content[t.id].J[WRITTEN[marks]][i])])]) };
    return b64urlEncode(JSON.stringify(obj));
  }

  /**
   * Parse and validate a payload. Never throws.
   * @returns {{ok:boolean, error?:string, set?:Object, warnings:string[]}}
   */
  function decode(code) {
    const warnings = [];
    let o;
    try { o = JSON.parse(b64urlDecode(String(code || ''))); } catch (e) { return { ok: false, error: 'This link is incomplete or damaged. Ask for the link again, and copy all of it.', warnings }; }
    if (!o || typeof o !== 'object' || o.v !== 1 || !Array.isArray(o.t)) return { ok: false, error: 'This link was made by a different version of VisualCS and cannot be read.', warnings };
    const int = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi;
    const set = { title: typeof o.n === 'string' ? o.n.slice(0, LIMITS.title) : '', minutes: int(o.m, 0, 240) ? o.m : 0, feedback: o.f === 1 ? 'end' : 'instant', shuffle: o.s === 1, topics: [] };
    let count = 0;
    o.t.slice(0, LIMITS.topics).forEach(row => {
      if (!Array.isArray(row) || typeof row[0] !== 'string') return;
      const id = row[0];
      if (!/^[a-z0-9-]+$/.test(id) || !VCS.topicById[id]) { warnings.push(`A topic in this set (“${id.slice(0, 40)}”) no longer exists on the site and was skipped.`); return; }
      const quiz = (Array.isArray(row[1]) ? row[1] : []).filter(x => Array.isArray(x) && int(x[0], 0, 999) && typeof x[1] === 'string').map(x => [x[0], x[1].slice(0, 4)]);
      const written = (Array.isArray(row[2]) ? row[2] : []).filter(x => Array.isArray(x) && WRITTEN[x[0]] && int(x[1], 0, 999) && typeof x[2] === 'string').map(x => [x[0], x[1], x[2].slice(0, 4)]);
      const take = Math.max(0, LIMITS.questions - count), q2 = quiz.slice(0, take), w2 = written.slice(0, Math.max(0, take - q2.length));
      count += q2.length + w2.length;
      if (q2.length || w2.length) set.topics.push({ id, quiz: q2, written: w2 });
    });
    if (count >= LIMITS.questions) warnings.push(`Only the first ${LIMITS.questions} questions are used.`);
    if (!set.topics.length) return { ok: false, error: 'This link does not contain any questions that exist on the site.', warnings };
    return { ok: true, set, warnings };
  }

  /**
   * Match the decoded references against the loaded content.
   * A question found at its index with the same fingerprint is used; otherwise it is looked up by
   * fingerprint (moved); otherwise it is reported as changed and skipped.
   */
  function resolve(set) {
    const quiz = [], written = [], warnings = [];
    set.topics.forEach(t => {
      const c = VCS.content[t.id], title = VCS.topicById[t.id].title;
      if (!c) { warnings.push(`“${title}” could not be loaded and was skipped.`); return; }
      let lost = 0;
      t.quiz.forEach(([k, h]) => { let i = c.K[k] && fpQuiz(c.K[k]) === h ? k : c.K.findIndex(q => fpQuiz(q) === h); if (i < 0) lost++; else quiz.push({ id: t.id, k: i, q: c.K[i] }); });
      t.written.forEach(([marks, k, h]) => { const list = c.J[WRITTEN[marks]] || []; let i = list[k] && fpWritten(list[k]) === h ? k : list.findIndex(w => fpWritten(w) === h); if (i < 0) lost++; else written.push({ id: t.id, marks, i, q: list[i][0], a: list[i][1] || VCS.essay(c) }); });
      if (lost) warnings.push(`${lost} question${lost === 1 ? '' : 's'} from “${title}” changed since this link was made and ${lost === 1 ? 'was' : 'were'} skipped.`);
    });
    return { quiz, written, warnings };
  }

  /** Deterministic shuffle keyed by the link, so everyone using the same link gets the same order. */
  function shuffle(arr, seedText) { const r = VCS.rng(parseInt(fp(seedText), 36)); const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r.next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  /** Load the engines plus the content files for the given topics. */
  const loadTopics = ids => VCS.loadScripts((VCS.dist ? [] : ['js/algos.js']).concat(ids.filter(id => !VCS.content[id]).map(id => 'js/content/' + id + '.js')));

  VCS.pset = { encode, decode, resolve, shuffle, fp, fpQuiz, fpWritten, b64urlEncode, b64urlDecode, loadTopics, LIMITS, WRITTEN };

  /* ------------------------------------------------------------------ page */
  if (!document.body || document.body.dataset.page !== 'practice') return;
  const $ = s => document.querySelector(s);
  const esc = s => VCS.esc(s);
  const plain = s => String(s).replace(/<[^>]+>/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
  const LABEL = { mcq: 'Multiple choice', scn: 'Scenario', tf: 'True / false', fill: 'Fill in', num: 'Numerical', order: 'Order', match: 'Match' };
  const codeFromHash = () => { const m = /[#&]s=([A-Za-z0-9_-]+)/.exec(location.hash); return m ? m[1] : null; };
  const linkFor = code => location.href.split('#')[0].split('?')[0] + '#s=' + code;

  function route() {
    const code = codeFromHash(), editing = /(^|[?&])edit\b/.test(location.search);
    $('#builder').classList.toggle('hidden', !!code && !editing);
    $('#learner').classList.toggle('hidden', !code || editing);
    if (code && !editing) learner(code); else builder(code);
  }
  window.addEventListener('hashchange', route);

  /* ---------------------------- builder ---------------------------- */
  let built = false;
  const sel = new Map(); // topicId → { quiz:Set<k>, written:Set<'marks:i'> }
  function builder(prefill) {
    if (built) return; built = true;
    const list = $('#b-topics'), search = $('#b-search');
    const draw = () => {
      const q = search.value.trim().toLowerCase();
      const hits = VCS.topics.filter(t => !sel.has(t.id) && (!q || (t.title + ' ' + t.id + ' ' + (t.tags || []).join(' ')).toLowerCase().includes(q))).slice(0, 40);
      list.innerHTML = hits.length ? hits.map(t => `<button class="btn btn-sm ps-add" data-id="${t.id}">＋ ${t.icon} ${esc(t.title)}</button>`).join('') : '<p class="muted">No matching topics.</p>';
    };
    search.addEventListener('input', draw);
    list.addEventListener('click', e => { const b = e.target.closest('.ps-add'); if (b) add(b.dataset.id); });
    async function add(id, quiz, written) {
      if (sel.has(id) || sel.size >= LIMITS.topics) return;
      sel.set(id, { quiz: new Set(), written: new Set() });
      await loadTopics([id]);
      const c = VCS.content[id]; if (!c) { sel.delete(id); alert('That topic could not be loaded.'); return; }
      const s = sel.get(id);
      (quiz || c.K.map((_, k) => k)).forEach(k => s.quiz.add(k));
      (written || []).forEach(w => s.written.add(w));
      draw(); drawSet(); update();
    }
    function drawSet() {
      const host = $('#b-set');
      if (!sel.size) { host.innerHTML = '<div class="empty">No topics yet. Search above and add one or more topics.</div>'; return; }
      host.innerHTML = Array.from(sel.entries()).map(([id, s]) => {
        const t = VCS.topicById[id], c = VCS.content[id];
        const wr = ['two', 'five', 'ten'].flatMap(k => (c.J[k] || []).map((w, i) => [k === 'two' ? 2 : k === 'five' ? 5 : 10, i, w[0]]));
        return `<details class="card ps-topic" open data-id="${id}"><summary><b>${t.icon} ${esc(t.title)}</b> <span class="chip ps-count"></span>
            <a class="chip" href="${VCS.url(t.path)}" target="_blank" rel="noopener">study page ↗</a> <button class="btn btn-sm btn-ghost ps-remove">Remove</button></summary>
          <div class="row mt-1"><button class="btn btn-sm ps-all">All quiz questions</button><button class="btn btn-sm ps-none">None</button></div>
          <div class="ps-qs">${c.K.map((q, k) => `<label><input type="checkbox" data-k="${k}" ${s.quiz.has(k) ? 'checked' : ''}> <span class="chip">${LABEL[q.t] || q.t}</span> ${esc(plain(q.q).slice(0, 160))}</label>`).join('')}</div>
          ${wr.length ? `<h4 class="mb-0 mt-2">Written questions <span class="faint">(learners see a model answer and mark themselves)</span></h4><div class="ps-qs">${wr.map(([m, i, q]) => `<label><input type="checkbox" data-w="${m}:${i}" ${s.written.has(m + ':' + i) ? 'checked' : ''}> <span class="chip">${m} marks</span> ${esc(plain(q).slice(0, 160))}</label>`).join('')}</div>` : ''}
        </details>`;
      }).join('');
    }
    $('#b-set').addEventListener('change', e => {
      const box = e.target.closest('input[type=checkbox]'), card = e.target.closest('.ps-topic'); if (!box || !card) return;
      const s = sel.get(card.dataset.id);
      if (box.dataset.k != null) s.quiz[box.checked ? 'add' : 'delete'](+box.dataset.k);
      if (box.dataset.w != null) s.written[box.checked ? 'add' : 'delete'](box.dataset.w);
      update();
    });
    $('#b-set').addEventListener('click', e => {
      const card = e.target.closest('.ps-topic'); if (!card) return; const id = card.dataset.id, s = sel.get(id);
      if (e.target.closest('.ps-remove')) { e.preventDefault(); sel.delete(id); draw(); drawSet(); update(); }
      else if (e.target.closest('.ps-all')) { VCS.content[id].K.forEach((_, k) => s.quiz.add(k)); card.querySelectorAll('input[data-k]').forEach(i => { i.checked = true; }); update(); }
      else if (e.target.closest('.ps-none')) { s.quiz.clear(); card.querySelectorAll('input[data-k]').forEach(i => { i.checked = false; }); update(); }
    });
    ['#b-title', '#b-min', '#b-fb', '#b-shuffle'].forEach(s => $(s).addEventListener('input', update));
    function current() {
      return { title: $('#b-title').value.trim(), minutes: +$('#b-min').value, feedback: $('#b-fb').value, shuffle: $('#b-shuffle').checked,
        topics: Array.from(sel.entries()).map(([id, s]) => ({ id, quiz: Array.from(s.quiz).sort((a, b) => a - b), written: Array.from(s.written).map(w => w.split(':').map(Number)) })).filter(t => t.quiz.length || t.written.length) };
    }
    function update() {
      document.querySelectorAll('.ps-topic').forEach(card => { const s = sel.get(card.dataset.id); card.querySelector('.ps-count').textContent = `${s.quiz.size} quiz · ${s.written.size} written`; });
      const set = current(), nq = set.topics.reduce((a, t) => a + t.quiz.length, 0), nw = set.topics.reduce((a, t) => a + t.written.length, 0), total = nq + nw;
      const out = $('#b-link'), ok = total > 0 && total <= LIMITS.questions;
      $('#b-summary').innerHTML = total ? `<b>${nq}</b> quiz and <b>${nw}</b> written question${nw === 1 ? '' : 's'} from <b>${set.topics.length}</b> topic${set.topics.length === 1 ? '' : 's'}${total > LIMITS.questions ? ` <span class="chip bad">limit is ${LIMITS.questions}</span>` : ''}` : 'Choose at least one question.';
      out.value = ok ? linkFor(encode(set)) : '';
      ['#b-copy', '#b-open'].forEach(s => { $(s).disabled = !ok; });
      $('#b-len').textContent = ok ? `${out.value.length} characters` : '';
    }
    $('#b-copy').onclick = async () => { const v = $('#b-link').value; try { await navigator.clipboard.writeText(v); } catch (e) { $('#b-link').select(); document.execCommand('copy'); } $('#b-copy').textContent = '✔ Copied'; setTimeout(() => { $('#b-copy').textContent = '📋 Copy link'; }, 1500); };
    $('#b-open').onclick = () => { window.open($('#b-link').value, '_blank', 'noopener'); };
    draw(); drawSet(); update();
    if (prefill) {
      const d = decode(prefill);
      if (d.ok) { $('#b-title').value = d.set.title; $('#b-min').value = String(d.set.minutes); $('#b-fb').value = d.set.feedback; $('#b-shuffle').checked = d.set.shuffle;
        loadTopics(d.set.topics.map(t => t.id)).then(async () => { for (const t of d.set.topics) { const r = resolve({ topics: [t] }); await add(t.id, r.quiz.map(x => x.k), r.written.map(x => x.marks + ':' + x.i)); } update(); }); }
    }
    window.__psReady = true;
  }

  /* ---------------------------- learner ---------------------------- */
  let timer = null;
  async function learner(code) {
    clearInterval(timer);
    const host = $('#learner');
    host.innerHTML = '<div class="empty">Loading the practice set…</div>';
    const d = decode(code);
    if (!d.ok) { host.innerHTML = `<section class="card"><h2 class="mt-0">This practice set cannot be opened</h2><p>${esc(d.error)}</p><a class="btn" href="${VCS.url('practice-set.html')}">Make a new practice set</a></section>`; window.__psReady = true; return; }
    await loadTopics(d.set.topics.map(t => t.id));
    const r = resolve(d.set), set = d.set, warnings = d.warnings.concat(r.warnings);
    let quizQs = r.quiz, written = r.written;
    if (set.shuffle) { quizQs = shuffle(quizQs, code); written = shuffle(written, code + 'w'); }
    const ids = set.topics.map(t => t.id).filter(id => VCS.content[id]);
    const title = set.title || 'Practice set', key = 'pset:' + fp(code), best = VCS.store.get(key, null);
    document.title = `${title} | VisualCS practice set`;
    host.innerHTML = `
      <header class="hero" style="--tp:#0f766e;--ts:#2563eb"><h1>🧑‍🏫 ${esc(title)}</h1>
        <p class="tagline">${quizQs.length} quiz question${quizQs.length === 1 ? '' : 's'}${written.length ? ` and ${written.length} written` : ''} · ${set.minutes ? set.minutes + ' minutes' : 'no time limit'} · ${set.feedback === 'end' ? 'answers shown after you submit' : 'feedback after each answer'}</p>
        <div class="row">${ids.map(id => { const t = VCS.topicById[id]; return `<a class="chip" href="${VCS.url(t.path)}">${t.icon} ${esc(t.title)}</a>`; }).join('')}</div></header>
      ${warnings.length ? `<div class="card ps-warn"><b>Note:</b><ul class="mb-0">${warnings.map(w => `<li>${esc(w)}</li>`).join('')}</ul></div>` : ''}
      <section class="card" id="l-start"><label>Your name (optional, only added to the summary you copy) <input id="l-name" maxlength="60" autocomplete="name"></label>
        ${best ? `<p class="muted mb-0">Your best on this set so far: ${best.score} / ${best.total}.</p>` : ''}
        <div class="mt-2"><button class="btn btn-primary" id="l-go">${set.minutes ? `Start · ${set.minutes} min ⏱` : 'Start'}</button></div></section>
      <section id="l-paper" class="hidden">
        ${set.minutes ? '<div class="timer" id="l-timer"><b>Time left</b><span class="t" id="l-clock">00:00</span></div>' : ''}
        ${quizQs.length ? '<h2 class="sub-h">Quiz</h2><div id="l-quiz"></div>' : ''}
        ${written.length ? '<h2 class="sub-h mt-4">Written questions</h2><div id="l-written" class="written"></div>' : ''}
        <div class="mt-3"><button class="btn btn-primary" id="l-submit">Finish and see results</button></div>
        <div id="l-result" class="mt-3"></div>
      </section>`;
    let quiz = null, done = false;
    $('#l-go').onclick = () => {
      $('#l-start').classList.add('hidden'); $('#l-paper').classList.remove('hidden');
      if (quizQs.length) quiz = VCS.quiz($('#l-quiz'), null, quizQs.map(x => Object.assign({}, x.q, { q: `<span class="chip" style="margin-right:.4rem">${esc(VCS.topicById[x.id].title)}</span>${x.q.q}` })), { deferred: set.feedback === 'end' });
      if (written.length) $('#l-written').innerHTML = written.map((w, i) => `<div class="qa"><div class="qa-q"><span class="marks">${w.marks} marks</span><p>W${i + 1}. ${w.q} <span class="faint">(${esc(VCS.topicById[w.id].title)})</span></p></div>
          <div style="padding:0 1rem 1rem"><textarea aria-label="Answer W${i + 1}" placeholder="Write your answer before looking at the model answer."></textarea></div>
          <div class="qa-answer"><h4>Model answer & marking points</h4>${w.a}<h4>Self-mark</h4><label>Marks you award yourself: <input type="number" min="0" max="${w.marks}" step="0.5" class="selfmark" data-max="${w.marks}" style="width:90px"></label></div></div>`).join('');
      if (set.minutes) { const end = Date.now() + set.minutes * 60000; const tick = () => { const left = Math.max(0, end - Date.now()); $('#l-clock').textContent = `${String(Math.floor(left / 60000)).padStart(2, '0')}:${String(Math.floor(left / 1000) % 60).padStart(2, '0')}`; $('#l-timer').classList.toggle('low', left < 60000); if (!left) finish(); }; tick(); timer = setInterval(tick, 500); }
      window.scrollTo(0, 0);
    };
    $('#l-submit') && ($('#l-submit').onclick = () => { if (done || confirm('Finish now? Unanswered questions count as wrong.')) finish(); });
    function finish() {
      if (done) return; done = true; clearInterval(timer);
      if (quiz) quiz.gradeAll();
      document.querySelectorAll('#l-written .qa').forEach(q => q.classList.add('open'));
      document.querySelectorAll('#l-written textarea').forEach(t => { t.readOnly = true; });
      $('#l-submit').disabled = true;
      const ok = quiz ? quiz.results() : [], score = ok.filter(Boolean).length, total = ok.length;
      const per = ids.map(id => { const idx = quizQs.map((x, k) => (x.id === id ? k : -1)).filter(k => k >= 0); return { id, right: idx.filter(k => ok[k]).length, n: idx.length }; }).filter(p => p.n);
      const prev = VCS.store.get(key, null); if (total && (!prev || score > prev.score)) VCS.store.set(key, { score, total, at: Date.now() });
      $('#l-result').innerHTML = `<div class="quiz-summary">${total ? `<div style="font-size:1.8rem;font-weight:800;font-family:var(--mono)">Quiz: ${score} / ${total} (${Math.round(score / total * 100)}%)</div>` : ''}
        ${per.length ? `<table class="tbl mt-1"><thead><tr><th>Topic</th><th>Score</th><th></th></tr></thead><tbody>${per.map(p => { const t = VCS.topicById[p.id]; return `<tr><td>${t.icon} ${esc(t.title)}</td><td class="mono">${p.right} / ${p.n}</td><td>${p.right < p.n ? `<a href="${VCS.url(t.path)}">Review this topic →</a>` : '✔'}</td></tr>`; }).join('')}</tbody></table>` : ''}
        ${written.length ? '<p>Read each model answer, compare it with yours point by point, and enter a self-mark.</p><div id="l-wtotal" class="mono"></div>' : ''}
        <div class="row mt-2"><button class="btn btn-primary" id="l-copy">📋 Copy result summary</button><span class="muted">Paste it into a message to whoever shared this set.</span></div></div>`;
      const wsum = () => { let s = 0, m = 0; document.querySelectorAll('#l-written .selfmark').forEach(i => { s += Math.min(Math.max(+i.value || 0, 0), +i.dataset.max); m += +i.dataset.max; }); return [s, m]; };
      const updW = () => { const el = $('#l-wtotal'); if (el) { const [s, m] = wsum(); el.textContent = `Written self-mark: ${s} / ${m}`; } };
      document.addEventListener('input', e => { if (e.target.classList && e.target.classList.contains('selfmark')) updW(); }); updW();
      $('#l-copy').onclick = async () => {
        const [s, m] = wsum(), name = $('#l-name').value.trim();
        const lines = [`VisualCS practice set: ${title}`, name ? `Name: ${name}` : null, `Date: ${new Date().toISOString().slice(0, 16).replace('T', ' ')}`,
          total ? `Quiz: ${score} / ${total} (${Math.round(score / total * 100)}%)` : null, ...per.map(p => `  ${VCS.topicById[p.id].title}: ${p.right} / ${p.n}`),
          written.length ? `Written (self-marked): ${s} / ${m}` : null, `Set: ${linkFor(code)}`].filter(x => x !== null);
        const text = lines.join('\n');
        try { await navigator.clipboard.writeText(text); $('#l-copy').textContent = '✔ Copied'; } catch (e) { window.prompt('Copy this summary:', text); }
      };
      $('#l-result').scrollIntoView({ behavior: 'smooth' });
    }
    if (!quizQs.length && !written.length) { $('#l-start').innerHTML = '<p>None of the questions in this set are available any more.</p>'; }
    host.insertAdjacentHTML('beforeend', `<p class="faint mt-3">Made by someone else? <a href="${VCS.url('practice-set.html')}?edit#s=${code}">Open a copy in the builder</a> to change it.</p>`);
    window.__psReady = true;
  }

  route();
})();
