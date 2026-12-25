/* VisualCS content — data quality and governance: quality dimensions (completeness, uniqueness, validity, consistency, accuracy, timeliness), profiling a table, cleaning, governance roles and models (centralised, decentralised, federated), lineage and catalogues, and privacy-preserving preprocessing (suppression, generalisation, perturbation, swapping, anatomization) with k-anonymity and l-diversity (sections A–M). Simulation: js/viz/data-quality-governance.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('data-quality-governance', {
    tagline: 'Big data is only as useful as it is trustworthy. <b>Profiling</b> measures quality dimensions such as completeness, uniqueness, validity and consistency; <b>governance</b> decides who owns, defines and may use each data set; and <b>privacy preprocessing</b> generalises and suppresses values until every person hides in a group of k with at least l different sensitive values.',
    A: {
      what: '<p><b>Data quality</b> is measured along dimensions. <b>Completeness</b>: the share of non-missing values in a column. <b>Uniqueness</b>: the share of distinct keys (duplicates lower it). <b>Validity</b>: the share of values that obey their rule or format, such as an e-mail pattern or an allowed range. <b>Consistency</b>: whether the same fact is recorded the same way, so “Califonia” next to “California” fails. <b>Accuracy</b> asks whether values match the real world, and <b>timeliness</b> whether they are recent enough. <b>Data profiling</b> computes these per column, together with types, distinct counts and distributions, before anyone trusts the data. Cleaning then deduplicates, standardises spellings, validates formats, imputes or flags missing values, and records every rule so it can be repeated. Veracity, the fourth V, is this problem at scale: errors multiply when billions of records arrive from many sources.</p><p><b>Data governance</b> sets the decision rights: <b>data owners</b> are accountable for a data set, <b>data stewards</b> maintain its definitions and quality rules, and custodians run the platforms. A <b>centralised</b> model puts one team in charge (consistent but slow), a <b>decentralised</b> one leaves each unit alone (fast but inconsistent), and a <b>federated</b> model sets shared standards centrally while domains own their data. Supporting tools include a <b>data catalogue</b> (what exists, what it means, who owns it), <b>lineage</b> (where each field came from and how it was transformed), access policies, and compliance with laws such as the GDPR. Before sharing data, <b>privacy-preserving preprocessing</b> protects people: <b>suppression</b> replaces a value with a wildcard (10115 → 101**), <b>generalisation</b> replaces it with a broader category (age 23 → 20–29), <b>perturbation</b> adds noise, <b>swapping</b> exchanges values between records, and <b>anatomization</b> splits quasi-identifiers and sensitive values into two tables linked by a group id. A table is <b>k-anonymous</b> if every combination of quasi-identifiers is shared by at least k records, and <b>l-diverse</b> if each such group holds at least l distinct sensitive values, so that knowing someone’s group does not reveal their diagnosis.</p>',
      why: 'Wrong or duplicated data produces confident wrong answers, and leaked personal data causes real harm and legal penalties. Quality and governance are what make analytics results usable and defensible.',
      problem: 'Know how trustworthy data is, decide who is responsible for it, and share it without exposing individuals.',
      where: 'Customer master data, data-lake onboarding, regulatory reporting, healthcare and census data releases, ML training sets.',
      happens: 'Profile → score dimensions → clean and document rules → assign owners and stewards → catalogue and lineage → apply access and privacy rules → monitor quality over time.',
      model: '<b>A hospital records office:</b> a clerk checks forms for blanks, duplicates, bad phone numbers and misspelt towns (profiling). The head of records decides who may see which files (governance). Before a study, names are removed, ages become age bands and postcodes are cut short, until every patient looks like at least two others and no group shares only one diagnosis (k-anonymity and l-diversity).',
      outcomes: ['Define the quality dimensions.', 'Profile a table and compute scores.', 'Describe cleaning steps.', 'Compare governance models and roles.', 'Apply the five privacy techniques.', 'Compute k and l for a table.']
    },
    B: {
      title: 'Seven customer rows and a study release',
      story: 'A retailer’s customer table had seven rows. Profiling showed: city missing in two rows (completeness 71 %), state filled in only three (43 %), customer 6 appearing twice (uniqueness 86 %, one exact duplicate), one malformed e-mail and one blank (validity 71 %), and “Califonia” in two of the three state values (consistency 33 %). The steward added rules to deduplicate on all columns, map misspellings to a reference list of states and validate e-mails at entry, and the catalogue recorded the owner and the lineage from the web form to the warehouse. Separately, a clinic wanted to share nine patient records with researchers. Raw age and postcode made every patient unique (k = 1). Generalising age to decades and suppressing the last two postcode digits produced three groups of three (k = 3), each with at least two different diagnoses (l = 2).',
      life: [['📝', 'Checking forms', 'Profiling.'], ['🗄️', 'Head of records', 'Data owner.'], ['🏷️', 'Library catalogue', 'Data catalogue.'], ['🧬', 'Family tree of a number', 'Lineage.'], ['🎭', 'Blurred faces', 'Anonymisation.']],
      tech: [['Great Expectations, Deequ', 'Quality tests', ''], ['Apache Atlas, DataHub', 'Catalogue and lineage', ''], ['ARX', 'Anonymisation tool', ''], ['Unity Catalog', 'Access governance', '']],
      map: [['Blank field', 'Completeness gap', ''], ['Same customer twice', 'Uniqueness gap', ''], ['Bad phone format', 'Validity gap', ''], ['Age band', 'Generalisation', ''], ['Cut postcode', 'Suppression', '']],
      reality: 'k-anonymity alone can fail when a group shares one diagnosis (homogeneity attack) or when an attacker has background knowledge, which is why l-diversity, t-closeness and differential privacy were proposed.'
    },
    C: {
      intro: 'Each dimension is a proportion; privacy is measured on groups of quasi-identifiers.',
      math: `<div class="formula">completeness = non-missing / rows &nbsp;·&nbsp; uniqueness = distinct keys / rows &nbsp;·&nbsp; validity = values passing rule / rows</div>
        <div class="formula">consistency = values matching the reference / non-missing values</div>
        <div class="formula">k = min group size over quasi-identifier combinations &nbsp;·&nbsp; l = min distinct sensitive values per group</div>`,
      diagram: {
        w: 1100, h: 220, title: 'From raw data to trusted, shareable data', desc: 'Quality, governance and privacy in order.',
        nodes: [['p', 10, 80, 170, 60, 'Profile', 'dimensions', 'blue'], ['c', 210, 80, 170, 60, 'Clean', 'dedupe, standardise', 'amber'], ['g', 410, 80, 190, 60, 'Govern', 'owners, stewards', 'purple'], ['l', 630, 80, 190, 60, 'Catalogue', 'lineage, policies', 'green'], ['a', 850, 80, 230, 60, 'Anonymise', 'k-anonymity, l-diversity', 'red']],
        edges: [['p', 'c', ''], ['c', 'g', ''], ['g', 'l', ''], ['l', 'a', '']]
      },
      legend: [['blue', 'Measure'], ['purple', 'Decide'], ['red', 'Protect']]
    },
    D: {
      intro: 'Profile a seven-row customer table dimension by dimension, see the cleaning fixes, compare governance models, then generalise and suppress a patient table and watch k and l rise. The sliders set the age band width and the postcode digits kept.',
      whatif: 'With 20-year age bands, what are k and l?',
      reality: 'Wider bands raise k but lose analytical detail: privacy and utility trade off.'
    },
    E: [
      ['Quality dimensions', 'Completeness, uniqueness, validity, consistency.', 'Measure.', '0.81 overall', 'Table', 'Scores', 'Clean.'],
      ['Profiling & cleaning', 'Find and fix issues.', 'Trust.', 'dedupe, standardise', 'Issues', 'Rules', 'Govern.'],
      ['Governance', 'Owners, stewards, models.', 'Decision rights.', 'Federated', 'Organisation', 'Model', 'Catalogue.'],
      ['Catalogue & lineage', 'What, where from, who.', 'Traceability.', 'form → warehouse', 'Pipelines', 'Lineage', 'Privacy.'],
      ['Privacy techniques', 'Suppress, generalise, perturb, swap, anatomize.', 'Protection.', '23 → 20–29', 'Records', 'Release', 'Measure.'],
      ['k and l', 'Group size and diversity.', 'Risk.', 'k = 3, l = 2', 'QIs', 'k, l', 'Done.']
    ],
    F: [
      { term: 'Data quality dimensions', alias: ['data quality', 'completeness', 'uniqueness', 'validity', 'consistency', 'accuracy', 'timeliness', 'quality dimensions'], def: 'Measurable aspects of fitness for use: completeness, uniqueness, validity, consistency, accuracy, timeliness.', purpose: 'Quantify trust.', how: 'Proportions per column or table.', example: 'Completeness of state = 3/7.', related: 'Profiling', deep: '<p>Dimensions are measured against rules agreed by the data steward.</p>' },
      { term: 'Data profiling', alias: ['profiling', 'data profiling', 'data cleaning', 'cleansing', 'deduplication', 'standardisation'], def: 'Computing statistics and rule checks per column to discover quality issues.', purpose: 'Know data before using it.', how: 'Types, nulls, distinct counts, patterns, ranges.', example: '2 misspelt states found.', related: 'Quality dimensions', deep: '<p>Cleaning rules should be versioned and repeatable, not hand edits.</p>' },
      { term: 'Data governance', alias: ['data governance', 'governance', 'data owner', 'data steward', 'custodian', 'centralised', 'decentralised', 'federated'], def: 'The decision rights and accountability for data: who owns, defines, may access and must protect it.', purpose: 'Consistent, compliant use.', how: 'Roles, policies, models.', example: 'Federated: central standards, domain ownership.', related: 'Catalogue', deep: '<p>Data mesh is a federated model with domain-owned data products.</p>' },
      { term: 'Catalogue and lineage', alias: ['data catalogue', 'data catalog', 'lineage', 'data lineage', 'metadata'], def: 'An inventory of data sets with meanings and owners, and a record of where each field came from.', purpose: 'Find, understand and trace data.', how: 'Harvest metadata; capture transformations.', example: 'form → staging → warehouse.', related: 'Governance', deep: '<p>Lineage answers “which reports break if this column changes?”</p>' },
      { term: 'Suppression and generalisation', alias: ['suppression', 'generalisation', 'generalization', 'masking', 'quasi-identifier', 'quasi identifier'], def: 'Replacing values with wildcards, or with broader categories, to hide individuals.', purpose: 'Raise group sizes.', how: '10115 → 101**; 23 → 20–29.', example: 'Postcode and age.', related: 'k-anonymity', deep: '<p>Quasi-identifiers are attributes that combine to identify a person (age, postcode, sex).</p>' },
      { term: 'Perturbation, swapping, anatomization', alias: ['perturbation', 'swapping', 'anatomization', 'anatomisation', 'noise', 'differential privacy'], def: 'Adding noise; exchanging values between records; splitting identifiers and sensitive values into linked tables.', purpose: 'Keep statistics, hide records.', how: 'Noise, swaps, group-id tables.', example: 'Salary + noise.', related: 'Generalisation', deep: '<p>Differential privacy gives a formal guarantee for noise addition.</p>' },
      { term: 'k-anonymity and l-diversity', alias: ['k-anonymity', 'k anonymity', 'l-diversity', 'l diversity', 'equivalence class', 'homogeneity attack'], def: 'Every quasi-identifier group has at least k records; each group has at least l distinct sensitive values.', purpose: 'Limit re-identification and attribute disclosure.', how: 'Generalise and suppress until satisfied.', example: 'k = 3, l = 2.', related: 'Suppression', deep: '<p>l-diversity defends against groups that all share one diagnosis.</p>' }
    ],
    G: function () {
      const B = VCS.bda, q = B.quality(B.CUSTOMERS), raw = B.kl(B.PATIENTS), g = B.generalise(B.PATIENTS), k = B.kl(g);
      return {
        intro: 'A seven-row customer table (id, name, city, state, country, email) and nine patients (age, postcode, diagnosis).',
        steps: [
          ['Completeness per column', `<div class="calc">${B.CUST_COLS.map((c, j) => `${c} ${q.completeness[j]}`).join(' · ')} → mean ${q.overall}</div>`],
          ['Uniqueness of id', `<div class="calc">6 distinct / 7 = ${q.uniqueness}; ${q.duplicates} exact duplicate row</div>`],
          ['Validity of e-mail', `<div class="calc">5 valid / 7 = ${q.validity}</div>`],
          ['Consistency of state', `<div class="calc">1 of 3 filled values in the reference list = ${q.consistency}</div>`],
          ['Raw patient table', `<div class="calc">every (age, postcode) unique → k = ${raw.k}</div>`],
          ['Generalise age, suppress 2 postcode digits', `<div class="calc">${k.classes} groups: k = ${k.k}, l = ${k.l}</div>`]
        ],
        result: `<p>Overall completeness ${q.overall}, consistency only ${q.consistency}. The released patient table is ${k.k}-anonymous and ${k.l}-diverse.</p>`,
        interpret: 'Quality scores point to the rules to fix; k and l quantify how hard it is to single someone out or learn their diagnosis.',
        tryit: ['A group has 4 records, all with diagnosis Flu. Its l?', '<div class="calc"><span class="hl">1</span> — homogeneity: knowing the group reveals the diagnosis</div>'],
        verify: { comp: q.completeness, overall: q.overall, uniq: q.uniqueness, valid: q.validity, cons: q.consistency, dup: q.duplicates, rawk: raw.k, k: [k.classes, k.k, k.l] }
      };
    },
    H: {
      tables: [
        { title: 'Privacy-preserving techniques', head: ['Technique', 'What it does', 'Example'], rows: VCS.bda.PRIVACY },
        { title: 'Governance models', head: ['Model', 'Who decides', 'Trade-off'], rows: [['Centralised', 'One central team', 'Consistent, slow'], ['Decentralised', 'Each business unit', 'Fast, inconsistent'], ['Federated', 'Central standards, domain ownership', 'Balanced, needs coordination']] }
      ],
      choose: { options: ['Generalisation', 'Suppression', 'Perturbation'], questions: [['Replace exact age with a 10-year band', [3, 0, 0], [1, 0, 0], 'Broader category.'], ['Replace the last postcode digits with *', [0, 3, 0], [0, 1, 0], 'Wildcard.'], ['Add random noise to salaries before release', [0, 0, 3], [0, 0, 1], 'Noise.']] }
    },
    I: {
      adv: [['Trustworthy analytics', 'Known quality.'], ['Accountability', 'Clear owners.'], ['Traceability', 'Lineage.'], ['Safe sharing', 'k, l guarantees.']],
      dis: [['Effort and cost', 'Stewards, tools.'], ['Bureaucracy risk', 'Slows teams.'], ['Utility loss', 'Generalisation blurs data.']],
      lim: [['Accuracy hard to measure', 'Needs ground truth.'], ['k-anonymity attacks', 'Homogeneity, background knowledge.'], ['High dimensions', 'Hard to anonymise.']],
      apps: [['Customer master data', ''], ['Health data release', ''], ['Regulatory reporting', ''], ['ML training data', '']]
    },
    J: {
      defs: [['Completeness', `Share of ${kw('non-missing')} values.`], ['Data steward', `Maintains ${kw('definitions and quality rules')}.`], ['l-diversity', `Each group has ≥ l ${kw('distinct sensitive')} values.`]],
      two: [['Name four quality dimensions.', '<p>Completeness, uniqueness, validity, consistency (also accuracy, timeliness).</p>'], ['What is data lineage?', '<p>Where a field came from and how it was transformed.</p>'], ['Difference between suppression and generalisation?', '<p>Wildcard vs broader category.</p>']],
      five: [['Profile the given customer table.', '<p>Completeness, uniqueness, validity, consistency.</p>'], ['Make the patient table 3-anonymous and compute l.', '<p>Decades, 101**: k = 3, l = 2.</p>']],
      ten: [['Explain data quality, governance and privacy-preserving preprocessing for big data, with calculations.', '<p>Full answer.</p>']],
      numerical: [['Completeness of state (3 of 7)?', '<div class="calc"><span class="hl">0.4286</span></div>'], ['Uniqueness with one duplicate in 7?', '<div class="calc"><span class="hl">0.8571</span></div>'], ['k of the generalised table?', '<div class="calc"><span class="hl">3</span></div>']],
      marks: '<ul class="mb-0"><li>Dimensions and profiling: 4.</li><li>Governance: 2.</li><li>Privacy and k, l: 4.</li></ul>',
      keywords: ['data quality', 'completeness', 'uniqueness', 'validity', 'consistency', 'accuracy', 'timeliness', 'profiling', 'cleaning', 'governance', 'data owner', 'data steward', 'federated', 'catalogue', 'lineage', 'quasi-identifier', 'suppression', 'generalisation', 'perturbation', 'swapping', 'anatomization', 'k-anonymity', 'l-diversity']
    },
    K: [
      { t: 'num', q: 'A column has 3 non-missing values out of 7 rows. Completeness (4 decimals)?', a: 0.4286, tol: 0.001, why: '3/7.' },
      { t: 'num', q: 'Nine records generalised into three groups of three. k?', a: 3, tol: 0, why: 'Smallest group.' },
      { t: 'mcq', q: 'Replacing postcode 10115 with 101** is…', o: ['Suppression', 'Generalisation', 'Perturbation', 'Swapping'], a: 0, why: 'Wildcard.', no: [null, 'Broader category, e.g. district name.', 'Noise.', 'Exchange.'] },
      { t: 'tf', q: 'True or false: a k-anonymous table can still reveal a diagnosis if a whole group shares it.', a: true, why: 'Homogeneity attack; needs l-diversity.' },
      { t: 'tf', q: 'True or false: in a federated governance model, one central team owns all data.', a: false, why: 'That is centralised.' },
      { t: 'fill', q: 'The record of where each field came from and how it was transformed is data ____.', a: ['lineage'], why: 'Lineage.' },
      { t: 'match', q: 'Match the issue to the dimension.', o: [['State blank', 'Completeness'], ['Customer listed twice', 'Uniqueness'], ['E-mail without a domain', 'Validity'], ['“Califonia” vs “California”', 'Consistency']], why: 'Dimensions.' },
      { t: 'scn', q: 'Researchers need patient data; age and postcode make each patient unique. First step?', o: ['Generalise age to bands and suppress postcode digits until k ≥ threshold', 'Delete the diagnosis', 'Share it as is under NDA', 'Sort the table'], a: 0, why: 'Raise k, keep utility.', no: [null, 'Destroys the study.', 'Still identifiable.', 'No.'] },
      { t: 'mcq', q: 'Who maintains a data set’s definitions and quality rules?', o: ['Data steward', 'Data owner', 'End user', 'Auditor'], a: 0, why: 'Stewardship.', no: [null, 'Accountable, not hands-on.', 'No.', 'No.'] },
      { t: 'order', q: 'Order preparing data for safe analytics.', o: ['Profile quality', 'Clean and document rules', 'Assign ownership and catalogue', 'Anonymise before sharing'], why: 'Measure → fix → govern → protect.' }
    ],
    L: { scenario: 'Explain how you would make a customer and patient data set trustworthy and shareable.', model: '<p>“First <b>profile</b> the data on quality dimensions: <b>completeness</b> (state filled in 3 of 7 rows, 0.43), <b>uniqueness</b> (one duplicate id, 0.86), <b>validity</b> (5 of 7 e-mails valid) and <b>consistency</b> (only 1 of 3 state values in the reference list). Clean with versioned rules: deduplicate, standardise spellings, validate at entry. <b>Governance</b> assigns an owner and a steward, preferably in a <b>federated</b> model, and a <b>catalogue</b> with <b>lineage</b> records meaning and origin. Before sharing patient data, apply <b>generalisation</b> (age → decade), <b>suppression</b> (postcode → 101**), or perturbation, swapping or anatomization. The raw table had k = 1; after generalising it has three groups of three, so it is <b>3-anonymous</b>, and each group has at least two diagnoses, so it is <b>2-diverse</b>.”</p>', checklist: ['Four dimensions with numbers', 'Cleaning rules', 'Owner/steward', 'Governance model', 'Catalogue + lineage', 'Five techniques', 'k and l'] },
    M: {
      myths: [['Removing names anonymises data.', 'Quasi-identifiers re-identify.', ''], ['k-anonymity is enough.', 'Needs l-diversity or more.', ''], ['Quality is an IT problem.', 'Business owners define it.', ''], ['More data fixes bad data.', 'Errors scale too.', ''], ['Governance means locking data away.', 'It enables safe use.', '']],
      sheet: { def: 'Measure, fix, own and protect data.', flow: 'profile → clean → govern → catalogue → anonymise', points: ['Completeness, uniqueness, validity, consistency.', 'Owner, steward, custodian.', 'Centralised, decentralised, federated.', 'Lineage traces fields.', 'Suppress, generalise, perturb, swap, anatomize.', 'k = min group; l = min diversity.'], keywords: ['quality', 'governance', 'lineage', 'k-anonymity'], formula: 'k = min |group|' }
    }
  });
})();
