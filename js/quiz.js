/* =========================================================
   VisualCS — quiz engine
   Formats: mcq · scn (scenario MCQ) · tf (true/false + justification)
            fill (blank, synonyms, case-insensitive) · num (tolerance)
            order (arrange steps: click, keyboard or drag) · match
   Every answer explains why the right answer is right AND why
   each distractor is wrong. Results persist in localStorage.

   Question shapes:
   {t:'mcq'|'scn', q, o:[...], a:index, why, no:[why option i is wrong]}
   {t:'tf', q, a:true|false, why}
   {t:'fill', q:'… ____ …', a:['accepted', 'synonym'], why}
   {t:'num', q, a:number, tol:absolute tolerance, unit, why}
   {t:'order', q, o:[steps in CORRECT order], why}
   {t:'match', q, o:[[left, right], ...], why}
   ========================================================= */
(function () {
  const VCS = (window.VCS = window.VCS || {});
  const LABEL = { mcq: 'Multiple choice', scn: 'Scenario', tf: 'True / False', fill: 'Fill in the blank', num: 'Numerical', order: 'Arrange the steps', match: 'Match the following' };
  const norm = s => String(s).toLowerCase().replace(/[\s_\-.,;:'"`()]+/g, ' ').trim();

  /** Deterministic shuffle (so a page reload shows the same order). */
  function shuffle(arr, seed) {
    const r = VCS.rng(seed); const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r.next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    // never present an "order" question already solved
    if (a.length > 1 && a.every((x, i) => x === arr[i])) a.push(a.shift());
    return a;
  }

  /**
   * Render a quiz.
   * @param {HTMLElement} host
   * @param {string|null} id topic id used as storage key (null = no persistence)
   * @param {Array<Object>} questions
   * @param {Object} [opt] {deferred:boolean — no per-question feedback until gradeAll(), title, onComplete(score,total)}
   * @returns {{gradeAll:function(), score:function():number, total:number}}
   */
  VCS.quiz = function (host, id, questions, opt = {}) {
    const { h } = VCS;
    const state = questions.map(() => ({ done: false, ok: false }));
    const items = [];
    host.innerHTML = '';
    const head = h('div', { class: 'quiz-head' }, `
      <div><b>${questions.length} questions</b> · <span class="muted">${Array.from(new Set(questions.map(q => LABEL[q.t]))).join(' · ')}</span></div>
      <div class="quiz-score" aria-live="polite"><span>Score</span><span class="big">0 / ${questions.length}</span><span class="muted best"></span></div>`);
    host.appendChild(head);
    const list = h('div'); host.appendChild(list);
    const foot = h('div', { class: 'quiz-actions' }, `
      <button class="btn" data-q="retry-wrong">↻ Retry wrong answers only</button>
      <button class="btn btn-ghost" data-q="reset">Reset quiz</button>`);
    if (!opt.deferred) host.appendChild(foot);
    const summary = h('div', { class: 'quiz-summary hidden mt-2', 'aria-live': 'polite' }); host.appendChild(summary);

    const rec = id ? VCS.progress.quiz(id) : null;
    if (rec) head.querySelector('.best').textContent = `· best ${rec.best}/${rec.total} · ${rec.attempts} attempt${rec.attempts === 1 ? '' : 's'}`;

    questions.forEach((q, i) => { const it = build(q, i); items.push(it); list.appendChild(it.el); });

    function build(q, i) {
      const el = h('div', { class: 'qq', id: (id || 'q') + '-q' + (i + 1) });
      el.innerHTML = `<div class="qq-top"><span class="qq-n">Q${i + 1}</span><span class="qq-type">${LABEL[q.t]}</span></div><div class="qq-q">${q.q}</div><div class="qq-body"></div>
        <div class="quiz-actions qa-row"></div><div class="qq-fb"></div>`;
      const body = el.querySelector('.qq-body'), row = el.querySelector('.qa-row'), fb = el.querySelector('.qq-fb');
      let collect, review;
      const seed = (id || 'x').length * 131 + i * 977;

      if (q.t === 'mcq' || q.t === 'scn' || q.t === 'tf') {
        const opts = q.t === 'tf' ? ['True', 'False'] : q.o;
        const ans = q.t === 'tf' ? (q.a ? 0 : 1) : q.a;
        let chosen = null;
        body.innerHTML = `<div class="opts" role="radiogroup">${opts.map((o, k) => `<button class="opt" role="radio" aria-checked="false" data-k="${k}"><span class="ol">${q.t === 'tf' ? (k ? 'F' : 'T') : 'ABCDEFG'[k]}</span><span>${o}<span class="why"></span></span></button>`).join('')}</div>`;
        body.addEventListener('click', e => {
          const b = e.target.closest('.opt'); if (!b || state[i].done) return;
          chosen = +b.dataset.k;
          body.querySelectorAll('.opt').forEach(x => { x.classList.toggle('sel', x === b); x.setAttribute('aria-checked', x === b); });
          if (!opt.deferred) grade();
        });
        collect = () => chosen;
        review = () => {
          const ok = chosen === ans;
          body.querySelectorAll('.opt').forEach((x, k) => {
            x.disabled = true;
            if (k === ans) x.classList.add('correct');
            else if (k === chosen) x.classList.add('wrong');
            if (q.no && q.no[k] && k !== ans) x.querySelector('.why').textContent = '✗ ' + q.no[k];
          });
          return { ok, given: chosen == null ? 'no answer' : opts[chosen], right: opts[ans] };
        };
      } else if (q.t === 'fill' || q.t === 'num') {
        body.innerHTML = `<div class="row"><input type="${q.t === 'num' ? 'number' : 'text'}" step="any" aria-label="Your answer" placeholder="${q.t === 'num' ? 'Enter a number' : 'Type your answer'}">${q.unit ? `<span class="muted">${q.unit}</span>` : ''}</div>`;
        const inp = body.querySelector('input');
        if (!opt.deferred) { row.innerHTML = '<button class="btn btn-primary btn-sm" data-check>Check</button>'; inp.addEventListener('keydown', e => { if (e.key === 'Enter') grade(); }); }
        collect = () => inp.value;
        review = () => {
          inp.disabled = true;
          let ok;
          if (q.t === 'num') ok = inp.value !== '' && Math.abs(parseFloat(inp.value) - q.a) <= (q.tol == null ? 1e-6 : q.tol);
          else ok = q.a.some(a => norm(a) === norm(inp.value));
          inp.style.borderColor = ok ? 'var(--ok)' : 'var(--bad)';
          return { ok, given: inp.value || 'no answer', right: q.t === 'num' ? `${q.a}${q.unit ? ' ' + q.unit : ''} (±${q.tol || 0})` : q.a[0] + (q.a.length > 1 ? ` (also accepted: ${q.a.slice(1).join(', ')})` : '') };
        };
      } else if (q.t === 'order') {
        const pool = shuffle(q.o, seed); let seq = [];
        body.innerHTML = `<div class="order-zone"><div><h5>Available steps — click (or drag) to add</h5><div class="order-list pool"></div></div>
          <div><h5>Your order — click a step to remove it</h5><div class="order-list seq" aria-label="Your order"></div></div></div>`;
        const P = body.querySelector('.pool'), Q = body.querySelector('.seq');
        const draw = () => {
          P.innerHTML = pool.filter(s => !seq.includes(s)).map(s => `<button class="order-item" draggable="true" data-s="${VCS.esc(s)}">${s}</button>`).join('');
          Q.innerHTML = seq.map((s, k) => `<button class="order-item" data-s="${VCS.esc(s)}"><b>${k + 1}</b>${s}</button>`).join('');
        };
        draw();
        body.addEventListener('click', e => {
          const b = e.target.closest('.order-item'); if (!b || state[i].done) return;
          const s = b.dataset.s;
          if (b.parentElement === P) seq.push(s); else seq = seq.filter(x => x !== s);
          draw();
          if (!opt.deferred && seq.length === q.o.length) row.innerHTML = '<button class="btn btn-primary btn-sm" data-check>Check order</button>';
        });
        body.addEventListener('dragstart', e => { const b = e.target.closest('.order-item'); if (b) e.dataTransfer.setData('text/plain', b.dataset.s); });
        Q.addEventListener('dragover', e => e.preventDefault());
        Q.addEventListener('drop', e => {
          e.preventDefault(); const s = e.dataTransfer.getData('text/plain');
          if (s && !seq.includes(s) && !state[i].done) { seq.push(s); draw(); if (!opt.deferred && seq.length === q.o.length) row.innerHTML = '<button class="btn btn-primary btn-sm" data-check>Check order</button>'; }
        });
        collect = () => seq;
        review = () => {
          const ok = seq.length === q.o.length && seq.every((s, k) => s === q.o[k]);
          Q.querySelectorAll('.order-item').forEach((b, k) => b.classList.add(seq[k] === q.o[k] ? 'ok' : 'bad'));
          return { ok, given: seq.length + ' steps placed', right: '<ol class="mb-0">' + q.o.map(s => `<li>${s}</li>`).join('') + '</ol>' };
        };
      } else if (q.t === 'match') {
        const rights = shuffle([...new Set(q.o.map(p => p[1]))], seed); /* a right-hand answer can apply to several items */
        body.innerHTML = q.o.map((p, k) => `<div class="match-row"><span>${p[0]}</span><select aria-label="Match for ${VCS.esc(p[0].replace(/<[^>]+>/g, ''))}" data-k="${k}"><option value="">— choose —</option>${rights.map(r => `<option>${r}</option>`).join('')}</select></div>`).join('');
        if (!opt.deferred) row.innerHTML = '<button class="btn btn-primary btn-sm" data-check>Check matches</button>';
        collect = () => Array.from(body.querySelectorAll('select')).map(s => s.value);
        review = () => {
          let ok = true;
          body.querySelectorAll('select').forEach((s, k) => { const good = s.value === q.o[k][1]; ok = ok && good; s.disabled = true; s.parentElement.classList.add(good ? 'ok' : 'bad'); });
          return { ok, given: '', right: '<ul class="mb-0">' + q.o.map(p => `<li>${p[0]} → <b>${p[1]}</b></li>`).join('') + '</ul>' };
        };
      }

      row.addEventListener('click', e => { if (e.target.closest('[data-check]')) grade(); });

      function grade() {
        if (state[i].done) return;
        const r = review();
        state[i] = { done: true, ok: r.ok };
        el.classList.add(r.ok ? 'correct' : 'wrong');
        row.innerHTML = '';
        const answerLine = r.ok ? '' : `<div class="mt-1"><b>Correct answer:</b> ${r.right}</div>`;
        fb.innerHTML = `<div class="explain ${r.ok ? 'ok' : 'bad'}"><b class="v">${r.ok ? '✔ Correct' : '✘ Not quite'}</b>${answerLine}<div class="mt-1"><b>Why:</b> ${q.why}</div></div>`;
        update();
      }
      return { el, grade, collect, reset: () => { const n = build(q, i); el.replaceWith(n.el); return n; } };
    }

    function score() { return state.filter(s => s.ok).length; }
    function update() {
      head.querySelector('.big').textContent = `${score()} / ${questions.length}`;
      if (state.every(s => s.done)) finish();
    }
    function finish() {
      const sc = score(), total = questions.length, pct = Math.round((sc / total) * 100);
      if (id) {
        const prev = VCS.progress.quiz(id) || { best: 0, attempts: 0 };
        const recd = { best: Math.max(prev.best || 0, sc), last: sc, total, attempts: (prev.attempts || 0) + 1, at: Date.now(), wrong: state.map((s, k) => (s.ok ? -1 : k)).filter(k => k >= 0) };
        VCS.store.set('quiz:' + id, recd);
        head.querySelector('.best').textContent = `· best ${recd.best}/${total} · ${recd.attempts} attempt${recd.attempts === 1 ? '' : 's'}`;
      }
      const msg = pct >= 80 ? '🎉 Exam-ready on this topic. Revisit Section J to polish written answers.'
        : pct >= 50 ? '👍 Good progress. Replay the Section D simulation for the questions you missed, then retry them.'
          : '📚 Work through Sections D–G again, then use “Retry wrong answers only”.';
      summary.classList.remove('hidden');
      summary.innerHTML = `<div style="font-size:2rem;font-weight:800;font-family:var(--mono)">${sc} / ${total} · ${pct}%</div><p class="mb-0">${msg}</p>`;
      if (opt.onComplete) opt.onComplete(sc, total);
    }

    foot.addEventListener('click', e => {
      const b = e.target.closest('[data-q]'); if (!b) return;
      const which = b.dataset.q;
      questions.forEach((q, k) => {
        if (which === 'reset' || (which === 'retry-wrong' && state[k].done && !state[k].ok)) {
          items[k] = items[k].reset(); state[k] = { done: false, ok: false };
        }
      });
      summary.classList.add('hidden');
      head.querySelector('.big').textContent = `${score()} / ${questions.length}`;
      const first = items.find((it, k) => !state[k].done); if (first) first.el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });

    return {
      total: questions.length,
      score,
      /** Grade every question (used by mock exams). */
      gradeAll() { items.forEach(it => it.grade()); },
      answered() { return items.map(it => it.collect()); },
      /** Per-question correctness (true / false), in question order. */
      results() { return state.map(s => s.ok); }
    };
  };
})();
