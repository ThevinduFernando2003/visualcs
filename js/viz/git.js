/* VisualCS simulation — Git areas, commit DAG, branch pointers, HEAD, merge vs rebase */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('git', function (kit) {
    let mode = 'merge';
    const box = kit.h('div', { style: 'padding:.4rem' }); kit.stage.appendChild(box);
    const X = { A: 90, B: 220, C: 380, D: 520, E: 380, M: 680, C2: 520, D2: 660 }, Y = { main: 230, feature: 120 };
    const pos = { A: [X.A, Y.main], B: [X.B, Y.main], C: [X.C, Y.feature], D: [X.D, Y.feature], E: [X.E, Y.main], M: [X.M, Y.main], "C′": [520, Y.main], "D′": [660, Y.main] };
    const hash = { A: '3f9a1c2', B: '8b04e7d', C: 'c41d9a0', D: 'd7e2b18', E: 'e15fa03', M: 'a90c6f4', "C′": '5c7d211', "D′": '9e3b8c6' };
    const parents = { A: [], B: ['A'], C: ['B'], D: ['C'], E: ['B'], M: ['E', 'D'], "C′": ['E'], "D′": ["C′"] };
    function build() {
      const base = [
        { s: 0, t: 'Edit and stage', x: '<code>git init</code>, create index.html, then <code>git add index.html</code>: the file’s content is copied into the staging area (index).', wd: ['index.html*'], idx: ['index.html'], commits: [], br: {}, head: 'main', cmd: '$ git add index.html' },
        { s: 1, t: 'Commit A', x: 'The index becomes a tree snapshot; commit A (no parent) is created and <b>main</b> is created pointing at it. HEAD → main.', wd: ['index.html'], idx: [], commits: ['A'], br: { main: 'A' }, head: 'main', cmd: '$ git commit -m "A: homepage"', nw: 'A' },
        { s: 1, t: 'Commit B', x: 'Commit B stores a new snapshot and points to its parent A. The branch pointer main moves forward to B automatically.', wd: ['style.css'], idx: [], commits: ['A', 'B'], br: { main: 'B' }, head: 'main', cmd: '$ git commit -am "B: styles"', nw: 'B' },
        { s: 2, t: 'Create and switch to feature', x: 'A new pointer <b>feature</b> is created at B and HEAD moves to it. No files are copied — a branch is just a 41-byte file holding a hash.', wd: [], idx: [], commits: ['A', 'B'], br: { main: 'B', feature: 'B' }, head: 'feature', cmd: '$ git switch -c feature' },
        { s: 3, t: 'Commit C on feature', x: 'C’s parent is B. Only <b>feature</b> moves (HEAD points to it); main stays at B.', commits: ['A', 'B', 'C'], br: { main: 'B', feature: 'C' }, head: 'feature', cmd: '$ git commit -am "C: login form"', nw: 'C', wd: [], idx: [] },
        { s: 3, t: 'Commit D on feature', x: 'feature → D.', commits: ['A', 'B', 'C', 'D'], br: { main: 'B', feature: 'D' }, head: 'feature', cmd: '$ git commit -am "D: validation"', nw: 'D', wd: [], idx: [] },
        { s: 3, t: 'Hotfix E on main → histories diverge', x: 'Switch back to main (working files revert to B’s snapshot) and commit E. Now main and feature have different commits after their <b>merge base</b> B.', commits: ['A', 'B', 'C', 'D', 'E'], br: { main: 'E', feature: 'D' }, head: 'main', cmd: '$ git switch main\n$ git commit -am "E: fix typo"', nw: 'E', wd: [], idx: [] }
      ];
      const merge = [{ s: 4, t: 'Merge feature into main', x: 'Git compares the merge base B with both tips (E and D), combines the changes, and creates merge commit <b>M with two parents</b>. History shows exactly when the branches joined; no existing commit changes.', commits: ['A', 'B', 'C', 'D', 'E', 'M'], br: { main: 'M', feature: 'D' }, head: 'main', cmd: '$ git merge feature', nw: 'M', wd: [], idx: [] }];
      const rebase = [
        { s: 5, t: 'Rebase feature onto main', x: 'Git takes the changes of C and D and <b>replays</b> them on top of E, creating brand-new commits C′ and D′ with new hashes. The old C and D are left unreferenced (shown faded).', commits: ['A', 'B', 'C', 'D', 'E', 'C′', 'D′'], fade: ['C', 'D'], br: { main: 'E', feature: 'D′' }, head: 'feature', cmd: '$ git switch feature\n$ git rebase main', nw: 'D′', wd: [], idx: [] },
        { s: 5, t: 'Fast-forward main', x: 'main has not diverged from feature any more, so merging just moves the pointer: a <b>fast-forward</b>. History is linear — but C and D were rewritten, so never do this to commits others already have.', commits: ['A', 'B', 'E', 'C′', 'D′'], br: { main: 'D′', feature: 'D′' }, head: 'main', cmd: '$ git switch main\n$ git merge feature   # fast-forward', wd: [], idx: [] }
      ];
      return base.concat(mode === 'merge' ? merge : rebase);
    }
    function render(i, f) {
      const th = VCS.plot.theme();
      const area = (t, items, col) => `<div class="card" style="padding:.6rem .8rem;border-top:4px solid ${col}"><b>${t}</b><div class="row mt-1">${items.length ? items.map(x => `<span class="chip">${x.replace('*', ' ✎')}</span>`).join('') : '<span class="faint">clean / empty</span>'}</div></div>`;
      let svg = `<svg viewBox="0 0 800 300" style="min-width:0;width:100%" role="img" aria-label="Commit graph"><text x="20" y="${Y.feature + 5}" font-size="12" style="fill:var(--faint)">feature line</text><text x="20" y="${Y.main + 5}" font-size="12" style="fill:var(--faint)">main line</text>`;
      f.commits.forEach(c => parents[c].forEach(p => { if (!f.commits.includes(p)) return; const a = pos[c], b = pos[p]; const fade = (f.fade || []).includes(c); svg += `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${th.axis}" stroke-width="3" opacity="${fade ? 0.25 : 1}"/>`; }));
      f.commits.forEach(c => { const p = pos[c], fade = (f.fade || []).includes(c), isNew = f.nw === c; svg += `<g opacity="${fade ? 0.3 : 1}"><circle cx="${p[0]}" cy="${p[1]}" r="24" fill="${isNew ? VCS.color('p') : 'var(--surface)'}" stroke="${VCS.color('p')}" stroke-width="3"/><text x="${p[0]}" y="${p[1] + 5}" text-anchor="middle" font-weight="800" font-size="15" style="fill:${isNew ? '#fff' : 'var(--text)'}">${c}</text><text x="${p[0]}" y="${p[1] + 42}" text-anchor="middle" font-family="monospace" font-size="10" style="fill:var(--muted)">${hash[c]}</text></g>`; });
      const labels = {}; Object.entries(f.br).forEach(([b, c]) => { (labels[c] = labels[c] || []).push(b); });
      Object.entries(labels).forEach(([c, bs]) => { const p = pos[c]; bs.forEach((b, k) => { const y = p[1] - 46 - k * 26; const isHead = f.head === b; const txt = b + (isHead ? ' ← HEAD' : ''); const bw = Math.max(70, txt.length * 8.5 + 16); svg += `<g><rect x="${p[0] - bw / 2}" y="${y - 14}" width="${bw}" height="22" rx="6" fill="${b === 'main' ? '#16a34a' : '#7c3aed'}"/><text x="${p[0]}" y="${y + 2}" text-anchor="middle" font-size="12" font-weight="800" fill="#fff">${txt}</text></g>`; }); });
      svg += '</svg>';
      box.innerHTML = `<div class="grid g-3">${area('Working directory', f.wd || [], '#64748b')}${area('Staging area (index)', f.idx || [], '#d97706')}${area(`Repository (${f.commits.length} commits)`, f.commits.map(c => `${c} ${hash[c]}`), VCS.color('p'))}</div>
        <div class="calc mt-1">${f.cmd}</div><div class="diagram-wrap mt-1">${svg}</div>`;
    }
    kit.caption('Integrate with');
    const mb = kit.button('Merge', () => { mode = 'merge'; mb.classList.add('on'); rb.classList.remove('on'); kit.setFrames(build(), true); kit.goTo(1e9); });
    const rb = kit.button('Rebase', () => { mode = 'rebase'; rb.classList.add('on'); mb.classList.remove('on'); kit.setFrames(build(), true); kit.goTo(7); });
    mb.classList.add('on');
    return { frames: build(), render };
  });
})();
