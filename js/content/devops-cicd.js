/* VisualCS content — DevOps and CI/CD: shared responsibility and automation, the deployment pipeline, DORA metrics (continuous delivery vs weekly releases), deployment strategies (big-bang, rolling, blue-green, canary) under a faulty release, and Infrastructure as Code plans (sections A–M). Simulation: js/viz/devops-cicd.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const STAGES = [['Build', 2, 0.03], ['Unit tests', 4, 0.08], ['Static analysis', 1, 0.03], ['Integration tests', 8, 0.05], ['Deploy to staging', 3, 0.01], ['Acceptance tests', 6, 0.04], ['Deploy to production', 2, 0.005]];
  const rng = seed => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  /** Push one commit through the pipeline; returns the stage reached and minutes used. */
  function pipeline(r) {
    let mins = 0; for (let k = 0; k < STAGES.length; k++) { mins += STAGES[k][1]; if (r() < STAGES[k][2]) return { ok: false, failAt: k, mins }; }
    return { ok: true, mins };
  }
  /**
   * Four weeks, 20 commits per week (every 2 working hours). CD: every commit deploys on its own (fix + rerun 45 min if red),
   * incident chance 5% per deploy, restored by rollback in 20 min. Weekly: one Friday release of the week's commits;
   * incident chance 1 − 0.95ⁿ, restore 240 min (search through n changes).
   */
  function dora(seed = 7) {
    const r = rng(seed), commits = [];
    for (let w = 0; w < 4; w++) for (let c = 0; c < 20; c++) commits.push({ week: w, t: w * 7 * 1440 + Math.floor(c / 4) * 1440 + 540 + (c % 4) * 120 });
    const cd = { deploys: 0, incidents: 0, lead: [], restore: [], runs: [] };
    commits.forEach(cm => { let t = cm.t, p; do { p = pipeline(r); cd.runs.push(p); t += p.mins; if (!p.ok) t += 45; } while (!p.ok); cd.deploys++; cd.lead.push(t - cm.t); if (r() < 0.05) { cd.incidents++; cd.restore.push(20); } });
    const wk = { deploys: 0, incidents: 0, lead: [], restore: [] };
    for (let w = 0; w < 4; w++) { const rel = w * 7 * 1440 + 4 * 1440 + 960 + 29, batch = commits.filter(c => c.week === w); wk.deploys++; batch.forEach(c => wk.lead.push(rel - c.t)); if (r() < 1 - Math.pow(0.95, batch.length)) { wk.incidents++; wk.restore.push(240); } }
    const sum = x => ({ perWeek: x.deploys / 4, leadH: x.lead.reduce((a, b) => a + b, 0) / x.lead.length / 60, cfr: x.incidents / x.deploys, mttr: x.restore.length ? x.restore.reduce((a, b) => a + b, 0) / x.restore.length : 0, incidents: x.incidents, deploys: x.deploys });
    return { cd: sum(cd), wk: sum(wk), runs: cd.runs, firstPass: cd.runs.filter(p => p.ok).length / cd.runs.length };
  }
  /* Deployment strategies: fraction of traffic on the new version at minute m (deploy starts at minute 5). */
  const STRATS = {
    'Big-bang': m => (m < 5 ? 0 : m < 8 ? null : 1),
    Rolling: m => (m < 5 ? 0 : Math.min(1, Math.floor((m - 5) / 3 + 1) * 0.2)),
    'Blue-green': m => (m < 5 ? 0 : 1),
    Canary: m => (m < 5 ? 0 : m < 10 ? 0.05 : m < 15 ? 0.25 : m < 20 ? 0.5 : 1)
  };
  /** Simulate 30 minutes at `rate` requests/min. New version errors at `bug`; old at 0.5%. The alert fires when the new version's error rate stays above 2% for 3 minutes (≥ 200 requests seen); rollback takes effect the next minute (big-bang must redeploy: 3 minutes down). impact = requests failed because of the release. */
  function release(name, bug = 0.08, rate = 1000) {
    const f = STRATS[name], rows = []; let failed = 0, impact = 0, newReq = 0, detected = null, share = 0, down = 0, redeploy = 0, bad = 0;
    for (let m = 0; m < 30; m++) {
      let frac;
      if (detected == null) frac = f(m);
      else if (name === 'Big-bang') frac = redeploy-- > 0 ? null : 0;
      else if (name === 'Rolling') frac = share = Math.max(0, share - 0.4);
      else frac = 0;
      if (frac === null) { failed += rate; impact += rate; down++; rows.push({ m, frac: null, failed, impact }); continue; }
      const nNew = rate * frac, eNew = nNew * bug, eOld = (rate - nNew) * 0.005;
      failed += eNew + eOld; impact += eNew; newReq += nNew; share = frac;
      bad = nNew > 0 && eNew / nNew > 0.02 ? bad + 1 : 0;
      if (detected == null && newReq >= 200 && bad >= 3) { detected = m; redeploy = 3; }
      rows.push({ m, frac, failed, impact });
    }
    return { name, rows, failed: Math.round(failed), impact: Math.round(impact), detected, down };
  }
  /* Infrastructure as Code: desired vs actual → plan */
  const DESIRED = { 'vm.web': { size: 'medium', count: 3 }, 'vm.worker': { size: 'small', count: 2 }, 'db.main': { engine: 'postgres-16', storage: 100 }, 'lb.public': { port: 443 }, 'bucket.qr': { versioning: true } };
  const ACTUAL = { 'vm.web': { size: 'small', count: 3 }, 'db.main': { engine: 'postgres-16', storage: 100 }, 'lb.public': { port: 80 }, 'vm.legacy': { size: 'large', count: 1 }, 'bucket.qr': { versioning: true } };
  function plan(des = DESIRED, act = ACTUAL) {
    const keys = [...new Set([...Object.keys(des), ...Object.keys(act)])].sort(), out = [];
    keys.forEach(k => {
      if (!act[k]) out.push({ k, op: 'create', diff: Object.entries(des[k]).map(([a, v]) => `${a} = ${v}`) });
      else if (!des[k]) out.push({ k, op: 'destroy', diff: [] });
      else { const d = Object.keys({ ...des[k], ...act[k] }).filter(a => String(des[k][a]) !== String(act[k][a])).map(a => `${a}: ${act[k][a]} → ${des[k][a]}`); out.push({ k, op: d.length ? 'update' : 'no-op', diff: d }); }
    });
    const c = op => out.filter(x => x.op === op).length;
    return { items: out, create: c('create'), update: c('update'), destroy: c('destroy'), same: c('no-op') };
  }
  VCS.devops = { STAGES, pipeline, dora, STRATS, release, DESIRED, ACTUAL, plan, rng };

  VCS.defineTopic('devops-cicd', {
    tagline: 'DevOps makes one team responsible for building <b>and</b> running software, and automates everything between a commit and production. Watch commits flow through a <b>CI/CD pipeline</b>, compare <b>DORA metrics</b> for continuous delivery vs weekly releases, see how <b>rolling</b>, <b>blue-green</b> and <b>canary</b> deployments limit the damage of a bad release, and let <b>Infrastructure as Code</b> compute what to change.',
    A: {
      what: 'Traditionally separate teams developed, released and supported software, with slow hand-offs between them. DevOps (development + operations) merges them, built on three principles: shared responsibility (the team that builds a service runs it), automation (of building, testing, deployment and infrastructure) and measurement (measure first, change later). Code management (version control with branching and merging) is the base. Continuous integration (CI) merges every change into the main branch and automatically builds and tests it, so “breaking the build” is noticed within minutes. Continuous delivery keeps the main branch always deployable through a deployment pipeline (build → unit tests → static analysis → integration tests → staging → acceptance tests); continuous deployment goes further and releases every passing change to production automatically. Deployment strategies reduce risk: rolling updates replace instances in batches, blue-green switches all traffic between two identical environments (instant rollback), canary releases send a small percentage of users to the new version and expand only while health metrics stay good, feature flags decouple deploying from releasing. Infrastructure as Code (IaC) describes servers, networks and databases declaratively in version-controlled files; a tool compares desired and actual state and applies the difference, so environments are reproducible. Containers package an application with its dependencies. DevOps performance is measured with the DORA metrics: deployment frequency, lead time for changes, change failure rate and time to restore service.',
      why: 'Agile shortened development, but releases still took weeks and failed often because large batches of change were integrated and deployed manually. Small, automated, frequent releases are both faster and safer: when something breaks, the cause is one small change and rollback is automatic.',
      problem: 'Deliver changes to users quickly, frequently and safely, with fast recovery when something goes wrong.',
      where: 'Web and mobile back ends, SaaS products, cloud platforms (GitHub Actions, GitLab CI, Jenkins; Kubernetes rollouts; Terraform/Pulumi for IaC; Argo CD).',
      happens: 'Commit → CI build and tests → artefact (container) → staging and acceptance → progressive production rollout (canary/blue-green) → monitoring → automatic rollback or full release → metrics feed back to planning.',
      model: '<b>A modern restaurant kitchen:</b> the chefs also serve and hear complaints (shared responsibility); every dish passes the same quality checks (pipeline); a new recipe is first served to one table (canary) before the whole room; the kitchen layout is drawn on a plan anyone can rebuild (IaC).',
      outcomes: ['Explain DevOps principles and benefits.', 'Describe CI, continuous delivery and continuous deployment.', 'Design a deployment pipeline.', 'Compute and compare DORA metrics.', 'Compare rolling, blue-green and canary deployments.', 'Explain Infrastructure as Code and read a plan.']
    },
    B: {
      title: 'Shipping the e-ticket app every day',
      story: 'The ticketing team pushes 20 small commits a week. Each runs through a 26-minute pipeline — build, unit tests, static analysis, integration tests, staging deploy, acceptance tests, production deploy — and a red stage means a quick fix and rerun. Over four weeks continuous delivery deploys 80 times with a lead time well under an hour, a handful of small incidents and a 20-minute rollback each. The old process released every Friday: one big batch, lead times of days, and because twenty changes ship at once, most releases contain at least one bad change — and finding it takes hours. Then a buggy version (8% of its requests fail) is released four ways. Big-bang deployment takes the site down for three minutes and then fails 8% of everyone; rolling exposes users gradually; blue-green exposes everyone but rolls back in one switch; canary exposes 5% of users, the monitor spots the error rate and pulls it back — the fewest failed requests. Finally, Terraform-style IaC compares the desired infrastructure with what exists and plans exactly what to create, update and destroy.',
      life: [['🍳', 'Chefs who also serve the tables', 'Shared responsibility.'], ['✅', 'Every dish checked the same way', 'Pipeline.'], ['🍽️', 'New recipe to one table first', 'Canary.'], ['🔀', 'Two identical stages, switch the lights', 'Blue-green.'], ['📐', 'Kitchen plan anyone can rebuild', 'IaC.']],
      tech: [['CI', 'Integrate and test every change', ''], ['CD', 'Always deployable / auto-deploy', ''], ['Pipeline', 'Automated stages', ''], ['Canary', 'Small % first', ''], ['IaC', 'Infrastructure in code', '']],
      map: [['Chefs serving', 'DevOps team', ''], ['Quality checks', 'Pipeline stages', ''], ['One table first', 'Canary', ''], ['Kitchen plan', 'Terraform files', '']],
      reality: 'High-performing teams in the DORA research deploy on demand (many times a day) with lead times under a day, change failure rates around 0–15% and restore in under an hour — the same practices make them both faster and more stable.'
    },
    C: {
      intro: 'Automate, release small, measure.',
      math: `<div class="formula">lead time = deploy time − commit time &nbsp;&nbsp; change failure rate = failed deploys ÷ deploys &nbsp;&nbsp; P(batch of n has a bad change) = 1 − (1 − p)ⁿ</div>
        <div class="formula" style="font-size:1rem">failed requests ≈ Σ<sub>minutes</sub> rate × (share on new × bug rate + share on old × base rate) &nbsp;&nbsp; IaC plan = desired − actual</div>`,
      diagram: {
        w: 1100, h: 200, title: 'The deployment pipeline', desc: 'Every commit is built and tested automatically, deployed to staging, accepted, then rolled out progressively to production while monitoring decides whether to continue or roll back.',
        nodes: [['c', 10, 70, 120, 60, 'Commit', 'version control', 'slate'], ['b', 160, 70, 140, 60, 'Build + unit', 'CI', 'blue'], ['i', 330, 70, 150, 60, 'Integration', 'static analysis', 'blue'], ['s', 510, 70, 150, 60, 'Staging', 'acceptance tests', 'purple'], ['p', 690, 70, 160, 60, 'Production', 'canary / blue-green', 'amber'], ['m', 880, 70, 200, 60, 'Monitor', 'metrics, logs, rollback', 'green']],
        edges: [['c', 'b', ''], ['b', 'i', ''], ['i', 's', ''], ['s', 'p', ''], ['p', 'm', ''], ['m', 'p', 'rollback'], ['m', 'c', 'feedback']]
      },
      legend: [['blue', 'Continuous integration'], ['purple', 'Continuous delivery'], ['amber', 'Release'], ['green', 'Operate']]
    },
    D: {
      intro: 'Watch commits run through the pipeline stage by stage (some fail and are fixed), compare four weeks of DORA metrics for continuous delivery and weekly releases, see how the four deployment strategies shift traffic, release a buggy version under each and count failed requests (with automatic rollback), and read an Infrastructure-as-Code plan.',
      whatif: 'Set the bug rate to 0: canary is slowest to finish but nothing fails. Raise it: canary’s advantage grows because so few users ever see the new version.',
      reality: 'Pipeline runs and DORA figures come from a seeded simulation; traffic, failures and rollback are computed minute by minute; the plan is a real desired-vs-actual diff.'
    },
    E: [
      ['Pipeline', 'Automated stages from commit to production.', 'Fast, repeatable releases.', 'CI/CD', 'Commit', 'Deployable artefact', 'Measure.'],
      ['DORA metrics', 'Frequency, lead time, failure rate, restore time.', 'Measure delivery performance.', 'Measurement', 'Deploy log', 'Four numbers', 'Release.'],
      ['Deployment strategies', 'Big-bang, rolling, blue-green, canary.', 'Control exposure.', 'Progressive delivery', 'New version', 'Traffic split', 'Failure.'],
      ['Faulty release', 'Monitor error rate; roll back.', 'Limit damage.', 'Automatic rollback', 'Metrics', 'Failed requests', 'Infra.'],
      ['Infrastructure as Code', 'Desired state → plan → apply.', 'Reproducible environments.', 'Declarative IaC', 'Config files', 'Plan', 'Culture.'],
      ['DevOps loop', 'Plan, code, build, test, release, deploy, operate, monitor.', 'Continuous improvement.', 'Shared responsibility', 'Feedback', 'Better releases', 'Repeat.']
    ],
    F: [
      { term: 'DevOps', alias: ['devops', 'development and operations', 'shared responsibility', 'you build it you run it'], def: 'A culture and set of practices merging development and operations with automation and measurement.', purpose: 'Fast, reliable delivery.', how: 'Shared responsibility, automation, measure first.', example: 'Ticket team runs its service.', related: 'Agile', deep: '<p>Driven by agile, service-based architectures (Amazon) and SaaS delivery.</p>' },
      { term: 'Continuous integration', alias: ['continuous integration', 'ci', 'breaking the build', 'build server'], def: 'Integrating every change into the main branch and building/testing it automatically.', purpose: 'Find integration problems in minutes.', how: 'Pipeline on every push.', example: 'Red build blocks merges.', related: 'Version control', deep: '<p>Fix a broken build before anything else.</p>' },
      { term: 'Continuous delivery / deployment', alias: ['continuous delivery', 'continuous deployment', 'cd', 'deployment pipeline'], def: 'Delivery: main is always releasable. Deployment: every passing change goes to production automatically.', purpose: 'Small, frequent releases.', how: 'Automated pipeline with gates.', example: '80 deploys in 4 weeks.', related: 'Pipeline', deep: '<p>Needs good automated tests and monitoring.</p>' },
      { term: 'Blue-green and canary', alias: ['blue green deployment', 'blue-green', 'canary', 'canary release', 'rolling update', 'progressive delivery', 'feature flag', 'deployment strategy'], def: 'Strategies that switch traffic between environments or expose a new version gradually.', purpose: 'Reduce release risk.', how: 'Load balancer weights + health checks.', example: '5% → 25% → 50% → 100%.', related: 'Rollback', deep: '<p>Blue-green rolls back instantly; canary limits exposure.</p>' },
      { term: 'Infrastructure as Code', alias: ['infrastructure as code', 'iac', 'terraform', 'declarative infrastructure', 'configuration management'], def: 'Describing infrastructure in versioned, declarative files applied by tools.', purpose: 'Reproducible, reviewable environments.', how: 'Desired vs actual → plan → apply.', example: 'Resize vm.web; destroy vm.legacy.', related: 'Containers', deep: '<p>Idempotent: applying twice changes nothing.</p>' },
      { term: 'DORA metrics', alias: ['dora', 'deployment frequency', 'lead time for changes', 'change failure rate', 'mttr', 'time to restore'], def: 'Four measures of delivery performance.', purpose: 'Measure first, change later.', how: 'From deploy and incident logs.', example: 'Lead time under an hour.', related: 'Monitoring', deep: '<p>Speed and stability improve together.</p>' },
      { term: 'Containers', alias: ['container', 'docker', 'image', 'kubernetes'], def: 'Packages of an application and its dependencies running isolated on a shared OS.', purpose: 'Same artefact everywhere.', how: 'Build an image once, run anywhere.', example: 'Ticket service image.', related: 'Docker', deep: '<p>Orchestrators run rollouts and health checks.</p>' }
    ],
    G: function () {
      const D = VCS.devops, M = D.dora(), rs = Object.keys(D.STRATS).map(n => D.release(n)), P = D.plan(), pc = x => Math.round(x * 100) + '%';
      return {
        intro: 'Four weeks of the ticket team’s changes; then one buggy release (8% errors) at 1,000 requests/min.',
        steps: [
          ['Pipeline', `<div class="calc">${D.STAGES.map(s => `${s[0]} ${s[1]} min`).join(' → ')} = ${D.STAGES.reduce((a, s) => a + s[1], 0)} min\nfirst-time pass rate ${pc(M.firstPass)}</div>`],
          ['DORA: continuous delivery', `<div class="calc">${M.cd.perWeek} deploys/week · lead ${M.cd.leadH.toFixed(2)} h · change failure ${pc(M.cd.cfr)} (${M.cd.incidents}/${M.cd.deploys}) · restore ${M.cd.mttr} min</div>`],
          ['DORA: weekly release', `<div class="calc">${M.wk.perWeek} deploy/week · lead ${M.wk.leadH.toFixed(1)} h · change failure ${pc(M.wk.cfr)} (${M.wk.incidents}/${M.wk.deploys}) · restore ${M.wk.mttr} min\nP(batch of 20 has a bad change) = 1 − 0.95²⁰ = ${pc(1 - Math.pow(0.95, 20))}</div>`],
          ['Buggy release', `<div class="calc">${rs.map(r => `${r.name.padEnd(10)} failed by the release ${r.impact}${r.detected != null ? ` · detected min ${r.detected}` : ''}${r.down ? ` · ${r.down} min down` : ''}`).join('\n')}</div>`],
          ['IaC plan', `<div class="calc">${P.items.map(x => `${x.op.padEnd(7)} ${x.k} ${x.diff.join(', ')}`).join('\n')}\n${P.create} to create, ${P.update} to update, ${P.destroy} to destroy</div>`]
        ],
        result: `<p>Continuous delivery: ${M.cd.perWeek} deploys a week, lead time ${M.cd.leadH.toFixed(1)} h, failure rate ${pc(M.cd.cfr)}; weekly: lead ${M.wk.leadH.toFixed(0)} h, failure rate ${pc(M.wk.cfr)}. For a bad release, canary fails ${rs.find(r => r.name === 'Canary').impact} requests vs ${rs.find(r => r.name === 'Blue-green').impact} for blue-green and ${rs.find(r => r.name === 'Big-bang').impact} for big-bang.</p>`,
        interpret: 'Small batches make failures rarer and cheaper; progressive delivery makes them smaller. Automation is what makes small batches affordable.',
        tryit: ['A batch of 10 changes, each 3% likely to be bad: chance the release has a bad change?', '<div class="calc">1 − 0.97¹⁰ = <span class="hl">26%</span></div>']
      };
    },
    H: {
      tables: [
        { title: 'Deployment strategies', head: ['Strategy', 'How', 'Exposure to a bug', 'Rollback', 'Cost'], rows: [['Big-bang', 'Stop old, start new', 'Everyone (+ downtime)', 'Redeploy old', 'Low'], ['Rolling', 'Replace instances in batches', 'Growing share', 'Roll back batches', 'Low'], ['Blue-green', 'Switch all traffic to a twin', 'Everyone, briefly', 'Instant switch', 'Double environment'], ['Canary', 'Small % first, expand if healthy', 'Small %', 'Drop canary', 'Needs good monitoring'], ['Feature flags', 'Deploy dark, enable per user', 'Chosen users', 'Toggle off', 'Flag management']] },
        { title: 'CI vs continuous delivery vs continuous deployment', head: ['', 'Continuous integration', 'Continuous delivery', 'Continuous deployment'], rows: [['Automated build/test', 'Yes', 'Yes', 'Yes'], ['Always releasable', '—', 'Yes', 'Yes'], ['Production release', 'Manual', 'Manual button', 'Automatic'], ['Needs', 'Tests', 'Pipeline + staging', 'Excellent tests + monitoring']] }
      ],
      choose: { options: ['Blue-green', 'Canary', 'Rolling'], questions: [['Need instant full rollback; can afford two environments', [3, 1, 0], [1, 0, 0], 'Switch back.'], ['Huge user base; want to expose a new version to 1% first', [0, 3, 1], [0, 1, 0], 'Canary.'], ['Many identical instances, limited spare capacity', [0, 1, 3], [0, 0, 1], 'Rolling.']] }
    },
    I: {
      adv: [['Faster delivery', 'Lead time hours not weeks.'], ['Fewer failures', 'Small batches.'], ['Fast recovery', 'Automated rollback.'], ['Reproducible infrastructure', 'IaC.']],
      dis: [['Up-front investment', 'Pipelines, tests, monitoring.'], ['Cultural change', 'Shared on-call.'], ['Tool sprawl', 'Many systems.']],
      lim: [['Needs good tests', 'Automation amplifies gaps.'], ['Regulated releases', 'Approvals still needed.'], ['Stateful changes', 'Database migrations are hard to roll back.']],
      apps: [['SaaS products', ''], ['Mobile back ends', ''], ['Cloud platforms', ''], ['Internal tools', '']]
    },
    J: {
      defs: [['Continuous integration', `Merge and ${kw('automatically build and test')} every change.`], ['Canary release', `Expose a new version to a ${kw('small percentage')} first.`], ['Infrastructure as Code', `Infrastructure defined in ${kw('versioned declarative files')}.`]],
      two: [['Three DevOps principles?', `<p>${kw('Shared responsibility, automation, measurement')}.</p>`], ['Benefit of blue-green?', `<p>${kw('Instant rollback')} by switching back.</p>`], ['Why small batches?', `<p>Lower ${kw('failure probability')} and easier diagnosis.</p>`]],
      five: [['Design a CI/CD pipeline for a mobile ticketing back end and draw it as a flowchart.', '<p>Build, unit, static analysis, integration, staging, acceptance, canary prod, monitor.</p>'], ['Give the advantages of Infrastructure as Code.', '<p>Reproducible, reviewable, versioned, fast recovery, no drift.</p>']],
      ten: [['A national service will be updated frequently and rolled out region by region. Recommend DevOps practices, a pipeline, a deployment strategy and metrics, with justification.', '<p>CI/CD, canary by region, feature flags, DORA metrics, IaC.</p>']],
      numerical: [['20 changes per release, each 5% likely to break: P(release breaks)?', '<div class="calc">1 − 0.95²⁰ = <span class="hl">64%</span></div>'], ['2 of 40 deploys caused incidents. Change failure rate?', '<div class="calc"><span class="hl">5%</span></div>']],
      marks: '<ul class="mb-0"><li>Practices: 3.</li><li>Pipeline: 3.</li><li>Strategy + justification: 2.</li><li>Metrics/IaC: 2.</li></ul>',
      keywords: ['DevOps', 'CI', 'continuous delivery', 'pipeline', 'blue-green', 'canary', 'rolling', 'rollback', 'IaC', 'DORA', 'containers']
    },
    K: [
      { t: 'mcq', q: 'Which strategy sends a small percentage of users to the new version first?', o: ['Big-bang', 'Blue-green', 'Canary', 'Waterfall'], a: 2, why: 'Canary.', no: ['All at once.', 'All at once.', null, 'Not a deployment strategy.'] },
      { t: 'num', q: 'Each of 10 changes is 5% likely to be faulty. P(a batch of all 10 contains a fault) in % (1 dp)?', a: 40.1, tol: 0.1, why: '1 − 0.95¹⁰.' },
      { t: 'tf', q: 'True or false: continuous deployment releases every change that passes the pipeline automatically.', a: true, why: 'Unlike continuous delivery.' },
      { t: 'mcq', q: 'Instant rollback by switching the load balancer back is a feature of…', o: ['Rolling', 'Blue-green', 'Big-bang', 'Manual release'], a: 1, why: 'Two environments.', no: ['Gradual.', null, 'No.', 'No.'] },
      { t: 'fill', q: 'Describing servers and networks in version-controlled declarative files is ____ as Code.', a: ['Infrastructure', 'infrastructure'], why: 'IaC.' },
      { t: 'scn', q: 'A new release raises the error rate to 9% for canary users. The pipeline should…', o: ['Continue to 100%', 'Roll back the canary automatically', 'Delete the database', 'Wait a week'], a: 1, why: 'Health gate.', no: ['Spreads damage.', null, 'No.', 'No.'] },
      { t: 'mcq', q: 'Which is NOT a DORA metric?', o: ['Deployment frequency', 'Lead time for changes', 'Lines of code per day', 'Change failure rate'], a: 2, why: 'Output, not delivery performance.', no: ['It is.', 'It is.', null, 'It is.'] },
      { t: 'order', q: 'Order the pipeline stages.', o: ['Build', 'Unit tests', 'Integration tests', 'Deploy to staging', 'Acceptance tests', 'Deploy to production'], why: 'Pipeline.' },
      { t: 'match', q: 'Match.', o: [['CI', 'Build and test every commit'], ['Blue-green', 'Switch between twin environments'], ['IaC', 'Infrastructure in code'], ['Canary', 'Small % first']], why: 'Terms.' },
      { t: 'num', q: '3 of 60 deployments caused incidents. Change failure rate (%)?', a: 5, tol: 0, why: '3/60.' },
      { t: 'tf', q: 'True or false: DevOps means the operations team is removed.', a: false, why: 'Responsibility is shared.' }
    ],
    L: { scenario: 'Explain to a manager why the team wants to move from monthly releases to DevOps with CI/CD.', model: '<p>“Big monthly releases bundle many changes, so the chance something breaks is high — <b>1 − (1 − p)ⁿ</b> — and finding the culprit is slow. With <b>CI</b> every change is built and tested in minutes; a <b>deployment pipeline</b> keeps main always releasable; <b>canary</b> or <b>blue-green</b> releases limit exposure and roll back automatically; <b>IaC</b> makes environments reproducible. We’d track the <b>DORA metrics</b> — deploy frequency, lead time, change failure rate and restore time — to prove it works.”</p>', checklist: ['Small batches', 'CI', 'Pipeline', 'Canary/blue-green', 'Rollback', 'IaC', 'DORA'] },
    M: {
      myths: [['Releasing more often means more failures.', 'Small batches fail less and recover faster.', ''], ['DevOps is a tool.', 'It is culture plus automation and measurement.', ''], ['Continuous delivery = continuous deployment.', 'Delivery keeps a manual release decision.', ''], ['Blue-green avoids exposing users to bugs.', 'Everyone is exposed until rollback; canary limits it.', ''], ['IaC is just scripts.', 'Declarative, versioned, idempotent desired state.', '']],
      sheet: { def: 'Shared responsibility + automation + measurement from commit to production.', flow: 'commit → CI → staging → canary/blue-green → monitor → rollback/expand', points: ['CI: build/test every commit.', 'Delivery vs deployment.', 'Small batches: 1 − (1 − p)ⁿ.', 'Canary limits exposure.', 'DORA: frequency, lead, CFR, restore.'], keywords: ['CI', 'CD', 'canary', 'IaC', 'DORA'], formula: 'P(fail) = 1 − (1 − p)ⁿ' }
    }
  });
})();
