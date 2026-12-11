/* =========================================================
   VisualCS — client-side search
   Scores topics by title, keywords, category and summary.
   Terms from loaded content (glossary page) are searched too.
   ========================================================= */
(function () {
  const VCS = (window.VCS = window.VCS || {});

  /**
   * Search topics.
   * @param {string} q free-text query
   * @returns {Array<Object>} registry topics ordered by relevance (all topics when q is empty)
   */
  VCS.search = function (q) {
    q = (q || '').trim().toLowerCase();
    if (!q) return VCS.topics.slice();
    const words = q.split(/\s+/).filter(Boolean);
    return VCS.topics.map(t => {
      const cat = VCS.catById[t.cat];
      const c = VCS.content && VCS.content[t.id];
      const termText = c && c.F ? c.F.map(f => f.term).join(' ').toLowerCase() : '';
      const hay = {
        title: t.title.toLowerCase(), id: t.id, tags: t.tags.join(' '), sum: t.summary.toLowerCase(),
        cat: cat.name.toLowerCase(), terms: termText, level: t.level.toLowerCase()
      };
      let s = 0;
      for (const w of words) {
        let hit = 0;
        if (hay.title.includes(w)) hit += hay.title.startsWith(w) ? 12 : 8;
        if (hay.id.includes(w)) hit += 4;
        if (hay.tags.includes(w)) hit += 6;
        if (hay.terms.includes(w)) hit += 4;
        if (hay.cat.includes(w)) hit += 3;
        if (hay.sum.includes(w)) hit += 2;
        if (hay.level === w) hit += 2;
        if (!hit) return { t, s: 0 };
        s += hit;
      }
      return { t, s };
    }).filter(r => r.s > 0).sort((a, b) => b.s - a.s).map(r => r.t);
  };
})();
