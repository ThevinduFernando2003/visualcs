/* VisualCS content — Git internals & branching (sections A–M). Simulation: js/viz/git.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  VCS.defineTopic('git', {
    tagline: 'Every commit is a <b>snapshot</b> pointing to its parent(s), forming a <b>DAG</b>. A branch is just a <b>movable pointer</b> to a commit; <b>HEAD</b> says where you are. Merge joins histories; rebase replays them.',
    A: {
      what: 'Git is a <b>distributed version-control system</b>: it records snapshots of a project over time, lets many people work in parallel on branches, and merges their work — with every developer holding the full history locally.',
      why: 'In 2005 the Linux kernel lost free access to its proprietary version-control tool (BitKeeper). Linus Torvalds wrote Git in a few weeks, designed for speed, integrity (content hashed with SHA-1) and massively parallel, distributed development.',
      problem: 'Track every change, who made it and why; undo mistakes; let teams work simultaneously without overwriting each other; review and integrate changes safely.',
      where: 'Virtually all software teams: GitHub, GitLab, Bitbucket; open-source projects (Linux, Kubernetes, React); also documentation, data-science notebooks and infrastructure-as-code.',
      happens: 'You edit files (working directory), choose changes to include (staging area / index), and commit a snapshot (repository). Branch pointers move forward with new commits; merges create commits with two parents; pushes and pulls synchronise repositories.',
      model: '<b>A tree of save points.</b> Each save point remembers the whole project and the save point before it. Branch names are sticky notes on save points; HEAD is the “you are here” marker.',
      outcomes: ['Explain working directory, staging area and repository.', 'Explain commits as snapshots with parent links (a DAG) and branches as pointers.', 'Predict the history after branch, commit, checkout, merge (fast-forward and three-way) and rebase.', 'Choose merge vs rebase and explain why not to rebase shared history.', 'Resolve a merge conflict conceptually.']
    },
    B: {
      title: 'Save points in a video game',
      story: 'In a game you save before a boss fight. If things go wrong you reload. You can also make a second save slot to try a risky path while keeping the safe one. Later you might combine what you learned on both paths. Each save remembers the full game state and which save it came from.',
      life: [['💾', 'Save point', 'Commit (snapshot).'], ['🔙', 'Which save it came from', 'Parent commit.'], ['🏷️', 'Save-slot name', 'Branch.'], ['📍', 'The slot you are playing', 'HEAD.'], ['🔀', 'Combining two paths', 'Merge.']],
      tech: [['📁', 'Working directory', 'Files you edit.'], ['🗃️', 'Staging area (index)', 'What goes into the next commit.'], ['🧾', 'Commit object', 'Tree snapshot + parent(s) + author + message, identified by a hash.'], ['➡️', 'Branch', 'A file containing one commit hash.'], ['🔁', 'Merge / rebase', 'Integrate histories.']],
      map: [['Save point', 'Commit', 'Git stores snapshots efficiently: unchanged files are reused (same hash), and objects are compressed.'], ['Save slot', 'Branch', 'Creating a branch copies nothing — it is a 41-byte pointer.'], ['Reloading a save', 'Checkout / reset', 'Uncommitted work is not saved anywhere; Git can only restore committed states (and stashes).']],
      reality: 'Git is a content-addressable object store: blobs (file contents), trees (directories) and commits, each named by its SHA-1 (moving to SHA-256) hash of its content. Changing anything in history changes every descendant hash — that is why rewriting shared history is dangerous.'
    },
    C: {
      intro: 'The three areas and the object model.',
      diagram: {
        w: 1100, h: 330, title: 'Git areas and commands', desc: 'Files move from the working directory to the staging area with git add, into the local repository with git commit, and to a remote repository with git push; fetch or pull bring remote commits back; checkout and restore move content back to the working directory.',
        nodes: [['wd', 20, 120, 200, 90, 'Working directory', 'files you edit', 'slate', { d: 'Your checked-out files, possibly modified.' }], ['idx', 290, 120, 200, 90, 'Staging area (index)', 'next commit’s content', 'amber', { d: 'A proposed snapshot built with git add.' }], ['repo', 560, 120, 220, 90, 'Local repository', '.git: objects + refs', 'p', { d: 'Commits, trees, blobs, branches and HEAD.' }], ['remote', 860, 120, 220, 90, 'Remote (origin)', 'GitHub / GitLab', 'blue', { d: 'Shared repository for collaboration.' }]],
        edges: [['wd', 'idx', 'git add'], ['idx', 'repo', 'git commit'], ['repo', 'remote', 'git push'], ['remote', 'repo', 'git fetch / pull', { curve: 50, ly: 30 }], ['repo', 'wd', 'git checkout / switch / restore', { curve: -70, ly: -30 }]],
        texts: [[20, 300, 'Commit object = tree (snapshot) + parent hash(es) + author + date + message → SHA hash. Branch = pointer to a commit. HEAD = pointer to the current branch.', { size: 12 }]]
      },
      legend: [['slate', 'Working directory'], ['amber', 'Index'], ['p', 'Repository'], ['blue', 'Remote']]
    },
    D: {
      intro: 'Follow a small project: two commits on main, a feature branch with two commits, a hotfix on main, then integrate the feature. Watch the staging area, the commit graph, branch pointers and HEAD move. Choose <b>merge</b> or <b>rebase</b> at the end.',
      whatif: 'Switch to <b>Rebase</b>: C and D are replayed as new commits C′ and D′ on top of E — a straight line, but with different hashes. That is why you never rebase commits others already pulled.',
      reality: 'Hashes here are short illustrative IDs; real Git uses 40-hex-character SHA-1 hashes computed from commit content.'
    },
    E: [
      ['Edit and stage', 'Modify files, then git add selected changes to the index.', 'Lets you craft focused commits.', 'Working directory → index', 'Edited files', 'Staged snapshot', 'Commit.'],
      ['Commit a snapshot', 'git commit stores the index as a tree + commit object pointing to its parent; the branch pointer moves to it.', 'Permanent, hashed record of the project state.', 'Repository', 'Index', 'New commit; branch advanced', 'Branch off.'],
      ['Create and switch branches', 'git switch -c feature creates a pointer at the current commit and moves HEAD to it.', 'Isolate work without copying files.', 'refs/heads, HEAD', 'Current commit', 'New branch pointer', 'Work in parallel.'],
      ['Diverge', 'Commits on feature and on main grow different lines of history.', 'Parallel development.', 'Commit DAG', 'Commits on two branches', 'Divergent history', 'Integrate.'],
      ['Merge', 'Find the merge base, combine changes, create a merge commit with two parents (or fast-forward if no divergence).', 'Preserves the true history of parallel work.', 'git merge', 'Two branch tips', 'Merge commit', 'Push.'],
      ['Rebase (alternative)', 'Replay the feature commits on top of main, creating new commits; history becomes linear.', 'Cleaner history for local, unshared work.', 'git rebase', 'Feature commits', 'Rewritten commits C′, D′', 'Fast-forward main.']
    ],
    F: [
      { term: 'Commit', def: 'A snapshot of the project plus metadata and parent pointer(s), identified by a hash.', purpose: 'Record states of the project.', how: 'Created from the staging area by git commit.', example: 'a1b2c3d “Add login form”.', related: 'Tree, blob', deep: '<p>A commit stores a pointer to a tree object (directory snapshot), not diffs. Diffs are computed when needed; packfiles store deltas for compactness.</p>' },
      { term: 'Staging area (index)', alias: ['staging area', 'index', 'git add'], def: 'The proposed next commit.', purpose: 'Choose exactly what to commit.', how: 'git add copies file versions into the index.', example: 'Stage only the bug fix, not debug prints.', related: 'Working directory', deep: '<p>git add -p stages individual hunks. git diff shows working vs index; git diff --staged shows index vs HEAD.</p>' },
      { term: 'Branch', def: 'A movable named pointer to a commit.', purpose: 'Parallel lines of development.', how: 'Advances automatically when you commit on it.', example: 'feature/login → c4f9…', related: 'HEAD', deep: '<p>Stored as a file in .git/refs/heads containing a commit hash — creating a branch is O(1).</p>' },
      { term: 'HEAD', def: 'Pointer to the currently checked-out branch (or commit, when detached).', purpose: 'Defines where new commits go.', how: 'git switch/checkout moves HEAD.', example: 'HEAD → main.', related: 'Detached HEAD', deep: '<p>In detached HEAD state new commits belong to no branch and can be lost after switching away unless you create a branch.</p>' },
      { term: 'Merge', alias: ['fast-forward', 'three-way merge', 'merge commit'], def: 'Integrating another branch’s changes.', purpose: 'Combine work.', how: 'Fast-forward if no divergence; otherwise three-way merge using the merge base, producing a commit with two parents.', example: 'git merge feature → commit M with parents E and D.', related: 'Merge conflict', deep: '<p>Conflicts arise when both sides changed the same lines differently; Git marks them with &lt;&lt;&lt;&lt;&lt;&lt;&lt;, =======, &gt;&gt;&gt;&gt;&gt;&gt;&gt; for manual resolution.</p>' },
      { term: 'Rebase', def: 'Re-applying commits on top of another base, creating new commits.', purpose: 'Linear history; update a feature branch with main.', how: 'For each commit compute its diff and apply it to the new base.', example: 'C, D become C′, D′ on top of E.', related: 'Golden rule', deep: '<p><b>Golden rule:</b> do not rebase commits that others have based work on — rewritten hashes cause duplicated history and painful conflicts. Interactive rebase (-i) can squash and reorder local commits.</p>' },
      { term: 'Remote, push, pull', alias: ['remote', 'push', 'pull', 'fetch', 'origin'], def: 'Remotes are other copies of the repository; push uploads commits, fetch downloads, pull = fetch + merge (or rebase).', purpose: 'Collaboration.', how: 'origin/main tracks the remote branch.', example: 'git push origin feature/login.', related: 'Pull request', deep: '<p>A push is rejected if it is not a fast-forward of the remote branch — you must integrate others’ work first.</p>' }
    ],
    G: {
      intro: 'A realistic sequence of commands and what Git does internally.',
      steps: [
        ['Start and first commit', '<div class="calc">$ git init\n$ git add index.html\n$ git commit -m "A: homepage"\n→ blob(index.html), tree, commit A (no parent); main → A; HEAD → main</div>'],
        ['Second commit', '<div class="calc">$ git commit -am "B: styles"\n→ commit B (parent A); main → B</div>'],
        ['Branch and work', '<div class="calc">$ git switch -c feature\n→ feature → B; HEAD → feature (no files copied)\n$ git commit -am "C: login form"   → feature → C (parent B)\n$ git commit -am "D: validation"   → feature → D (parent C)</div>'],
        ['Hotfix on main', '<div class="calc">$ git switch main\n$ git commit -am "E: fix typo"   → main → E (parent B)\nHistory has diverged: merge base = B</div>'],
        ['Integrate with merge', '<div class="calc">$ git merge feature\n→ three-way merge of B (base), E (ours), D (theirs)\n→ commit M with parents E and D; main → M</div>'],
        ['…or with rebase', '<div class="calc">$ git switch feature && git rebase main\n→ C′ (parent E), D′ (parent C′) — new hashes\n$ git switch main && git merge feature   → fast-forward main → D′</div>']
      ],
      result: '<p>Merge: 6 commits (A, B, C, D, E, M), history shows the parallel work. Rebase: A–B–E–C′–D′, linear, but C and D were replaced by new commits.</p>',
      interpret: 'Both produce the same final files (if there are no conflicts); they differ only in how history is recorded.',
      tryit: ['main is at B. You create feature from B and make commits C and D; nobody commits to main. What does git merge feature do on main?', '<p>A <b>fast-forward</b>: main simply moves its pointer from B to D — no merge commit is needed because main has not diverged.</p>']
    },
    H: {
      tables: [{ title: 'Merge vs rebase', head: ['Aspect', 'Merge', 'Rebase'], rows: [['History shape', 'True, branched (merge commits)', 'Linear'], ['Commit hashes', 'Unchanged', 'Rewritten (new commits)'], ['Safe on shared branches', 'Yes', 'No — only on local/unshared commits'], ['Conflicts', 'Resolved once', 'May be resolved per replayed commit'], ['Traceability', 'Shows when branches were integrated', 'Cleaner log, less context']] }, { title: 'Git vs centralised VCS (SVN)', head: ['Aspect', 'Git (distributed)', 'SVN (centralised)'], rows: [['History location', 'Every clone has full history', 'Central server'], ['Offline work', 'Commit, branch, diff offline', 'Mostly needs server'], ['Branching', 'Cheap pointers', 'Directory copies'], ['Speed', 'Local operations are fast', 'Network-bound']] }],
      choose: { options: ['Merge', 'Rebase', 'Squash merge'], questions: [['Is the branch shared with others already?', [3, 0, 1], [1, 2, 1], 'Never rewrite shared history.'], ['Do you want a clean linear history for a small local branch?', [0, 3, 1], [1, 0, 1], 'Rebase local work before sharing.'], ['Do you want each feature to appear as one commit on main?', [0, 1, 3], [1, 1, 0], 'Squash merge condenses a PR into one commit.']] }
    },
    I: {
      adv: [['Distributed', 'Full history everywhere; offline work.'], ['Cheap branching', 'Experiment freely.'], ['Integrity', 'Content hashing detects corruption.'], ['Fast', 'Most operations are local.'], ['Ecosystem', 'GitHub/GitLab pull requests, CI.']],
      dis: [['Steep learning curve', 'Index, detached HEAD, rebase confuse beginners.'], ['Large binaries', 'Repos bloat; need Git LFS.'], ['History rewriting risks', 'Force-push can destroy others’ work.'], ['Monorepo scale', 'Huge repos need special tooling.']],
      lim: [['Large media assets', 'Use Git LFS or asset storage.'], ['Fine-grained file locking', 'Centralised tools suit some game/art workflows.'], ['Secrets', 'Committed secrets remain in history; rotate them.']],
      apps: [['Open source', 'Linux, Kubernetes, React on GitHub.'], ['Enterprise', 'Pull-request code review workflows.'], ['CI/CD', 'Commits trigger builds and deployments.'], ['GitOps', 'Infrastructure state stored in Git.'], ['Documentation', 'Docs-as-code.']]
    },
    J: {
      defs: [['Git', `A ${kw('distributed version control system')} that stores ${kw('snapshots')} as ${kw('commits')} linked into a ${kw('DAG')}.`], ['Branch', `A ${kw('movable pointer')} to a commit.`], ['Merge', `Combining histories, creating a ${kw('merge commit')} with ${kw('two parents')} unless a ${kw('fast-forward')} is possible.`]],
      two: [['What is the staging area?', '<p>The <mark class="kw">index</mark>: the proposed contents of the next commit, filled by git add.</p>'], ['What is HEAD?', '<p>A pointer to the <mark class="kw">current branch</mark> (or commit).</p>'], ['When does a fast-forward merge happen?', '<p>When the target branch has <mark class="kw">not diverged</mark>, so its pointer can simply move forward.</p>']],
      five: [['Explain Git’s three areas and the basic workflow with commands.', '<p>Working directory → git add → staging area → git commit → repository → git push → remote; git pull/fetch back; diagram from Section C.</p>'], ['Compare merge and rebase.', '<p>Use the Section H table and the golden rule.</p>']],
      ten: [['Describe Git’s internal model and branching. Illustrate with a commit graph how branches are created, diverge and are integrated by merge and rebase.', '<p>Introduction (DVCS, history) → objects (blob, tree, commit, hashes) → three areas → branches & HEAD → worked sequence with graph (Section G) → merge (fast-forward vs three-way, conflicts) → rebase and golden rule → collaboration (push/pull/PR) → conclusion.</p>']],
      compare: [['Compare Git with a centralised VCS.', '<p>Use the Section H Git vs SVN table.</p>']],
      numerical: [['Starting from A–B on main, you branch feature, add 3 commits; main gets 2 commits; then you merge feature into main. How many commits exist in total, and how many parents does the newest commit have?', '<div class="calc">A, B + 3 feature + 2 main = 7, plus merge commit M = <span class="hl">8 commits</span>\nM has <span class="hl">2 parents</span></div>']],
      marks: '<ul class="mb-0"><li>Areas and workflow: 3.</li><li>Branches/HEAD as pointers: 2.</li><li>Commit graph diagram: 3.</li><li>Merge vs rebase: 2.</li></ul>',
      keywords: ['distributed version control', 'working directory', 'staging area', 'commit', 'snapshot', 'SHA hash', 'branch', 'HEAD', 'merge', 'fast-forward', 'rebase', 'merge conflict', 'remote']
    },
    K: [
      { t: 'mcq', q: 'What does creating a branch actually do in Git?', o: ['Copies all files', 'Creates a pointer to the current commit', 'Makes a new repository', 'Uploads to GitHub'], a: 1, why: 'A branch is a tiny ref file containing a commit hash.', no: ['No copying happens.', null, 'Same repository.', 'Local operation.'] },
      { t: 'order', q: 'Order the basic workflow.', o: ['Edit files in the working directory', 'git add to stage changes', 'git commit to record a snapshot', 'git push to share with the remote'], why: 'Working dir → index → local repo → remote.' },
      { t: 'tf', q: 'True or false: rebasing rewrites commits, producing new hashes.', a: true, why: 'True. Replayed commits have different parents, so different hashes.' },
      { t: 'fill', q: 'The pointer telling Git which branch you are on is called ____.', a: ['head'], why: 'HEAD.' },
      { t: 'scn', q: 'You rebased a branch your teammate already pulled and force-pushed. They now see duplicate commits. What rule was broken?', o: ['Always use merge commits', 'Never rebase shared/public history', 'Never create branches', 'Always squash'], a: 1, why: 'Rewriting shared history diverges from others’ copies.', no: ['Not a rule.', null, 'No.', 'Not a rule.'] },
      { t: 'mcq', q: 'main has not changed since feature was created. git merge feature on main performs…', o: ['A three-way merge', 'A fast-forward', 'A rebase', 'A conflict'], a: 1, why: 'main’s pointer simply moves to feature’s tip.', no: ['Not needed.', null, 'Different command.', 'No divergence.'] },
      { t: 'num', q: 'How many parent commits does a normal merge commit have?', a: 2, tol: 0, why: 'One per merged branch tip.' },
      { t: 'match', q: 'Match command to effect.', o: [['git add', 'Stage changes'], ['git commit', 'Record a snapshot'], ['git switch -c x', 'Create and move to branch x'], ['git merge x', 'Integrate x into current branch'], ['git fetch', 'Download remote commits without merging']], why: 'Everyday commands.' },
      { t: 'scn', q: 'You committed an API key last week and pushed it. Best response?', o: ['Delete the file in a new commit', 'Rotate/revoke the key immediately, then purge it from history', 'Rebase silently', 'Rename the file'], a: 1, why: 'Anyone could already have copied it; history still contains it.', no: ['History keeps it.', null, 'Does not remove copies elsewhere.', 'Still in history.'] },
      { t: 'tf', q: 'True or false: Git stores each commit as a list of line diffs.', a: false, why: 'False. Commits reference full snapshots (trees); diffs are computed; packfiles compress storage.' }
    ],
    L: { scenario: 'A friend working on a group project keeps emailing zipped folders named final_v7_REAL.zip and asks why everyone says “just use Git”.', model: '<p>“Git keeps a <b>history of snapshots</b> of your project, called <b>commits</b>, each with a message and a link to the previous one, so you can always go back. You choose which changes go into a snapshot with <b>git add</b>, then <b>git commit</b>. Each teammate can work on their own <b>branch</b> — a label pointing at their latest snapshot — without breaking others’ work. When a feature is ready you <b>merge</b> it back; Git combines the changes automatically unless two people edited the same lines, which it flags as a <b>conflict</b> to fix by hand. Everyone has the full history locally, and GitHub keeps the shared copy with <b>push</b> and <b>pull</b>.”</p>', checklist: ['Snapshots with history (commits)', 'Staging then committing', 'Branches as parallel work', 'Merging and conflicts', 'Distributed copies + GitHub', 'Easy rollback'] },
    M: {
      myths: [['A branch is a copy of the code.', 'It is a pointer to a commit.', ''], ['Commits store diffs.', 'They store snapshots (trees); diffs are derived.', ''], ['git pull is just download.', 'pull = fetch + merge/rebase.', ''], ['Rebase is always better than merge.', 'Rebase rewrites history; never on shared branches.', ''], ['Deleting a file in a new commit removes secrets.', 'Old commits still contain them.', '']],
      sheet: { def: 'Distributed VCS storing project snapshots as hashed commits in a DAG; branches are pointers; HEAD marks the current branch.', flow: 'edit → git add (index) → git commit (snapshot, parent) → branch moves ; switch -c → diverge → merge (FF or 3-way, 2 parents) | rebase (replay → new hashes) → push/pull', points: ['Three areas: working dir, index, repository.', 'Branch = pointer; HEAD = current branch.', 'Fast-forward when no divergence.', 'Merge commit has two parents.', 'Never rebase shared history.'], keywords: ['commit', 'branch', 'HEAD', 'merge', 'rebase'] }
    }
  });
})();
