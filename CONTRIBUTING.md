# Contributing to VisualCS

Thank you for helping students learn by *seeing*. Contributions of every size are welcome — from fixing one wrong number to adding a whole topic.

## Ground rules

1. **Accuracy over simplicity.** Simplify the language, never the mechanism. If a visual simplifies, add an “In reality…” note.
2. **Numbers are computed, not typed.** Worked examples (`G`) should be functions that compute every value from the same data the simulation uses.
3. **Zero dependencies.** Plain HTML/CSS/JS, inline SVG and `<canvas>`. No frameworks, CDNs, fonts or build steps. Everything must work by double-clicking `index.html` (no `fetch()` of local files).
4. **Accessible.** Keyboard operable, colour is never the only signal (use shapes/labels), honour `prefers-reduced-motion`.
5. **One global.** Only `window.VCS`.

## Project layout

```
index.html, dashboard.html, concept-map.html, glossary.html, mock-exam.html, cheatsheets.html, about.html, 404.html
css/      style.css (tokens, layout) · components.css · animations.css · print.css
js/       registry.js  ← single source of truth for topics
          core.js · i18n.js · search.js · navigation.js · interactions.js
          stepper.js (Stepper + Flow SVG engine + flowSim) · plot.js (canvas kit) · algos.js (shared algorithms)
          quiz.js · topic.js (renders Sections A–M)
          content/<id>.js  ← all text, exam material and quiz for a topic
          viz/<id>.js      ← the Section D simulation
topics/<category>/<id>.html  ← generated shells (do not hand-edit)
tools/    build-pages.js · check-topics.js · check-links.js · verify-math.js · smoke-test.js
```

## Add a new topic in 5 steps

1. **Register it** in `js/registry.js` (`T(id, title, category, icon, primaryColour, secondaryColour, summary, tags, prereq, related, minutes)`) and give it a level.
2. **Generate its page:** `node tools/build-pages.js` (creates `topics/<category>/<id>.html` with SEO tags).
3. **Write the content** in `js/content/<id>.js` (copy the schema below; `topics/_TEMPLATE.html` explains it too).
4. **Write the simulation** in `js/viz/<id>.js` with `VCS.defineSim(id, kit => ({ frames, render }))` — or declaratively with `VCS.flowSim(diagramSpec, steps)`.
5. **Check it:** `node tools/check-topics.js && node tools/check-links.js && node tools/verify-math.js`, and if you have Chrome: `node tools/smoke-test.js <id> --shots`. Open a PR.

## Content schema (`js/content/<id>.js`)

```js
VCS.defineTopic('my-topic', {
  tagline: 'one-sentence hero subtitle (HTML allowed)',
  A: { what, why, problem, where, happens, model, outcomes: [..3–5], prior? },           // 30-second overview
  B: { title, story, life: [[icon, title, text]], tech: [[icon, title, text]],
       map: [[analogy, technical, whereItBreaks]], reality },                            // analogy + mapping
  C: { intro?, math?: 'html formula panel', diagram?: FlowSpec, legend?: [[colour, label]], notes? },
  D: { intro, whatif?, reality? },                                                       // text around the simulation
  E: [[title, what, why, who, input, output, next], ...],                                // stages; frame.s indexes these
  F: [{ term, alias?: [], def, purpose, how, example, related?, deep }],                 // terminology cards
  G: { intro, steps: [[title, html]], result, interpret?, tryit?: [question, answerHtml] } // or a function returning it
  H: { intro?, tables: [{ title, head: [], rows: [[]] }], visual?, choose?: { options: [], questions: [[q, yesScores, noScores, why]] } },
  I: { adv: [[t, x]], dis: [[t, x]], lim: [[t, x]], apps: [[t, x]] },
  J: { defs: [[term, html]], two: [[q, a]], five: [[q, a]], ten: [[q, a]], compare?: [[q, a]], numerical?: [[q, a]], marks: 'html', keywords: [] },
  K: [ /* ≥ 10 questions, see quiz formats below */ ],
  L: { scenario, model, checklist: [] },                                                 // explain it to someone else
  M: { myths: [[wrong, right, why]], sheet: { def, flow, points: [5], keywords: [3–5], formula? } }
});
```

Wrap exam keywords in `<mark class="kw">…</mark>`.

### Quiz formats (`K`)

| Type | Shape |
|---|---|
| Multiple choice / scenario | `{ t: 'mcq' \| 'scn', q, o: [...], a: index, why, no: [why each wrong option is wrong] }` |
| True / false | `{ t: 'tf', q, a: true \| false, why }` |
| Fill in the blank | `{ t: 'fill', q, a: ['answer', 'accepted synonym'], why }` |
| Numerical | `{ t: 'num', q, a: number, tol: tolerance, unit?, why }` |
| Arrange the steps | `{ t: 'order', q, o: [steps in the correct order], why }` |
| Match | `{ t: 'match', q, o: [[left, right], ...], why }` |

### Flow diagrams (Sections C and D)

```js
{ w, h, title, desc,
  groups: [[x, y, w, h, label, colour]],
  nodes:  [[id, x, y, w, h, label, sub, colour, { d: 'does', i: 'input', o: 'output' }]],
  edges:  [[from, to, label, { via: [[x, y]], dash, curve, both }]],
  texts:  [[x, y, text, { size, colour, anchor }]] }
```

Colours: `'p'` (topic primary), `'s'` (secondary) or a palette name (`blue, green, purple, red, amber, teal, pink, slate, cyan, orange, indigo`).

`VCS.flowSim(spec, steps)` steps: `{ s: stage, t: title, x: narration, a: [active node ids], p: [[from, to, label, colour]], c: { nodeId: ['cells', '*new', '~faded', '!alert', '^pointer'] }, n: { nodeId: 'note' }, l: { nodeId: 'label' }, data }`. Cells, notes and labels accumulate, so jumping to any step reproduces its exact state.

## Style guide

- Short sentences; define every term the first time you use it.
- No wall of text longer than ~120 words without a list, table or visual.
- Use concrete numbers and real examples (companies, datasets).
- Quizzes must explain **why the right answer is right and why each distractor is wrong**.
- British or American spelling is fine — be consistent within a file.

## Translations

Sinhala and Tamil strings live in `js/i18n.js` (`UI` and `TERMS` arrays: `[english, sinhala, tamil]`). Native speakers: please review and extend. Always keep the English technical term visible.

## Reporting a content error

Open an issue using **Content / accuracy error** and include the topic, the section letter (A–M), what is wrong and a reference if possible.
