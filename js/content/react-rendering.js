/* VisualCS content — React rendering & reconciliation (sections A–M). Simulation: js/viz/react-rendering.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /** Simplified list reconciliation: compares children by key (or index) and returns DOM operations. */
  VCS.reconcile = function (oldList, newList, useKeys) {
    const ops = [];
    if (!useKeys) {
      const n = Math.max(oldList.length, newList.length);
      for (let i = 0; i < n; i++) {
        const o = oldList[i], nw = newList[i];
        if (o && nw) { if (o.text !== nw.text) ops.push({ op: 'update', at: i, from: o.text, to: nw.text, keepState: o.id }); else ops.push({ op: 'keep', at: i, text: o.text }); }
        else if (nw) ops.push({ op: 'insert', at: i, text: nw.text });
        else ops.push({ op: 'remove', at: i, text: o.text });
      }
      return ops;
    }
    const oldByKey = new Map(oldList.map((o, i) => [o.id, i]));
    newList.forEach((nw, i) => { if (!oldByKey.has(nw.id)) ops.push({ op: 'insert', at: i, text: nw.text }); else { const oi = oldByKey.get(nw.id); ops.push({ op: oi === i ? 'keep' : 'move', at: i, from: oi, text: nw.text }); } });
    oldList.forEach(o => { if (!newList.some(n => n.id === o.id)) ops.push({ op: 'remove', text: o.text }); });
    return ops;
  };
  VCS.defineTopic('react-rendering', {
    tagline: 'You describe the UI as a function of state. When state changes React <b>re-renders</b> to a new element tree, <b>diffs</b> it against the previous one (reconciliation), and <b>commits</b> only the minimal DOM changes. <b>Keys</b> tell it which list items are which.',
    A: {
      what: 'React is a JavaScript library for building user interfaces from <b>components</b>. Rendering turns components into a tree of React elements (often called the virtual DOM); <b>reconciliation</b> compares the new tree with the previous one and updates the real DOM minimally.',
      why: 'Manually updating the DOM (jQuery era) led to tangled code where UI and data drifted out of sync. Facebook created React (2013) so developers could re-describe the whole UI for each state, while React efficiently figures out the minimal DOM operations.',
      problem: 'Keep a complex interactive UI consistent with changing data, with predictable code and good performance.',
      where: 'Facebook, Instagram, WhatsApp Web, Netflix, Airbnb, Discord; React Native for mobile apps; frameworks like Next.js.',
      happens: 'A state update schedules a render; React calls affected component functions to produce new elements; it diffs element trees (same type → update props, different type → replace subtree, lists → match by key); in the commit phase it applies DOM mutations, then runs effects.',
      model: '<b>Spot-the-difference between two photos.</b> React takes a new photo of what the UI should be, compares it with the last photo, and only repaints the differences on the real screen.',
      outcomes: ['Explain render vs commit phases.', 'Explain the virtual DOM / element tree and why diffing is needed.', 'Apply React’s heuristics: element type and keys.', 'Explain why array index keys cause bugs and extra work.', 'Identify unnecessary re-renders and how memoisation helps.']
    },
    B: {
      title: 'An architect redrawing a plan',
      story: 'An architect keeps a drawing of a house. When the owner wants a change, the architect redraws the whole plan on tracing paper, lays it over the old one, circles the differences, and the builders change only those bits. If rooms are labelled, moving the “kitchen” label tells builders it’s the same room moved, not a demolished and rebuilt one.',
      life: [['📐', 'The plan', 'React element tree (virtual DOM).'], ['🏠', 'The real house', 'Browser DOM.'], ['🖍️', 'Redrawing the plan', 'Render phase.'], ['🔍', 'Overlaying and circling differences', 'Reconciliation (diffing).'], ['👷', 'Builders changing only circled parts', 'Commit phase.']],
      tech: [['🧩', 'Component', 'Function returning JSX.'], ['📦', 'Props & state', 'Inputs and local data.'], ['🌳', 'Element tree', 'Lightweight JS objects describing UI.'], ['🔑', 'Keys', 'Stable identity for list items.'], ['🖼️', 'DOM', 'Expensive real browser nodes.']],
      map: [['Redrawing everything', 'Re-running component functions', 'Re-rendering is cheap JS; touching the DOM is the expensive part.'], ['Room labels', 'Keys', 'Keys must be stable and unique among siblings — not array indexes for dynamic lists.'], ['Circled differences', 'Minimal DOM mutations', 'React uses O(n) heuristics, not a perfect tree-diff algorithm.']],
      reality: 'React Fiber (since React 16) splits rendering into interruptible units of work, letting React 18’s concurrent features prioritise urgent updates (typing) over less urgent ones. The commit phase itself is synchronous.'
    },
    C: {
      intro: 'React’s update pipeline.',
      diagram: {
        w: 1100, h: 260, title: 'React render and commit pipeline', desc: 'An event calls setState, which schedules an update. In the render phase, React calls component functions to produce a new element tree and reconciles it with the previous tree to compute changes. In the commit phase, it applies DOM mutations, the browser paints, and effects run.',
        groups: [[200, 20, 430, 220, 'Render phase (pure, interruptible)', 'p'], [650, 20, 440, 220, 'Commit phase (synchronous)', 'green']],
        nodes: [['ev', 20, 90, 160, 80, 'Event', 'click / input / fetch', 'slate'], ['set', 220, 60, 170, 60, 'setState', 'schedule update', 'amber'], ['ren', 220, 150, 170, 70, 'Call components', 'new element tree', 'p'], ['rec', 420, 90, 190, 90, 'Reconcile (diff)', 'type & key heuristics', 'purple'], ['dom', 670, 60, 180, 60, 'Mutate DOM', 'minimal changes', 'green'], ['paint', 670, 150, 180, 70, 'Browser paints', 'layout + paint', 'cyan'], ['eff', 880, 90, 190, 90, 'Run effects', 'useEffect / layout effects', 'pink']],
        edges: [['ev', 'set', ''], ['set', 'ren', ''], ['ren', 'rec', ''], ['rec', 'dom', 'effects list'], ['dom', 'paint', ''], ['paint', 'eff', '']]
      },
      legend: [['p', 'Render phase'], ['purple', 'Reconciliation'], ['green', 'Commit phase']],
      notes: '<div class="table-wrap"><table><thead><tr><th>Diffing heuristic</th><th>What React does</th></tr></thead><tbody><tr><td>Different element type (div → span, A → B)</td><td>Destroy old subtree (state lost), build new one</td></tr><tr><td>Same type, different props</td><td>Keep the node/instance, update changed attributes/props</td></tr><tr><td>Lists of children</td><td>Match children by <code>key</code>; unmatched keys are inserted/removed; moved keys are moved</td></tr></tbody></table></div>'
    },
    D: {
      intro: 'A shopping list with three items, each with a note typed into an input. We prepend “Tea”. Compare what reconciliation does with <b>index keys</b> versus <b>stable id keys</b>: number of DOM operations and whether the typed notes stay with the right item.',
      whatif: 'Switch to <b>key = index</b>: React thinks item 0 changed from Milk to Tea, item 1 from Eggs to Milk… and the note typed next to “Milk” now appears next to “Tea”.',
      reality: 'React DevTools Profiler shows which components rendered and why; React.memo, useMemo and stable keys reduce unnecessary work.'
    },
    E: [
      ['Initial render', 'Components return JSX → React elements → React creates real DOM nodes once.', 'Turn the description into a page.', 'react-dom', 'Component tree', 'DOM nodes', 'Wait for updates.'],
      ['State update', 'An event calls setState; React schedules a re-render of that component (and its children).', 'UI must reflect new data.', 'useState setter / scheduler', 'New state', 'Scheduled update', 'Render.'],
      ['Render phase', 'React calls the component function again to get a new element tree.', 'Declarative: describe the whole UI for the new state.', 'Component functions', 'Props + state', 'New element tree', 'Diff it.'],
      ['Reconciliation', 'Compare new tree with old: same type → update; different type → replace; children matched by key.', 'Find the minimal set of changes cheaply (O(n) heuristics).', 'Reconciler (Fiber)', 'Old + new trees', 'List of mutations', 'Lists need keys.'],
      ['List diffing with keys', 'Keys identify items across renders so React can insert/move instead of rewriting every row.', 'Correctness (state stays with the right item) and efficiency.', 'Reconciler', 'Keyed children', 'Insert/move/remove ops', 'Commit.'],
      ['Commit phase', 'Apply DOM mutations, browser paints, then effects run.', 'Only now does the real page change.', 'react-dom + browser', 'Mutations', 'Updated screen', 'Next update.']
    ],
    F: [
      { term: 'Component', def: 'A function (or class) that returns a description of UI.', purpose: 'Reusable, composable UI building blocks.', how: 'function Card(props) { return <div>{props.title}</div>; }', example: '<TodoList items={items} />', related: 'Props, state', deep: '<p>Components should be pure during rendering: same props/state → same output, no side effects (those belong in effects/event handlers).</p>' },
      { term: 'JSX & React elements', alias: ['jsx', 'element', 'virtual dom'], def: 'JSX is syntax that compiles to React.createElement calls, producing plain-object elements describing the UI.', purpose: 'Readable UI description; cheap objects to diff.', how: '<li>Milk</li> → { type: "li", props: { children: "Milk" } }.', example: 'Element tree = the “virtual DOM”.', related: 'Reconciliation', deep: '<p>Creating element objects is cheap; React avoids touching the real DOM, which triggers layout and paint.</p>' },
      { term: 'Reconciliation', alias: ['diffing', 'diff'], def: 'The algorithm React uses to compare element trees and decide DOM updates.', purpose: 'Minimal, correct DOM changes.', how: 'Heuristics: different type ⇒ replace subtree; same type ⇒ update; children matched by key.', example: 'Changing a &lt;div&gt; to a &lt;section&gt; remounts its whole subtree.', related: 'Fiber', deep: '<p>A general tree diff is O(n³); React’s assumptions make it O(n).</p>' },
      { term: 'Keys', alias: ['key'], def: 'A special prop giving list children a stable identity among siblings.', purpose: 'Let React match items across renders.', how: 'Use database ids, not array indexes, for lists that change order or length.', example: '{items.map(i => <Item key={i.id} …/>)}', related: 'List rendering', deep: '<p>Index keys cause state (inputs, focus, animations) to attach to positions instead of items when the list is reordered or prepended. Changing a key deliberately remounts a component (a reset trick).</p>' },
      { term: 'Render vs commit', alias: ['render phase', 'commit phase'], def: 'Render: compute what should change (pure, may be paused). Commit: apply changes to the DOM (synchronous).', purpose: 'Separation enables concurrency and consistency.', how: 'Effects run after commit.', example: 'A component can render without the DOM changing (if output is identical).', related: 'Effects', deep: '<p>In StrictMode development React intentionally double-invokes render functions to surface impure code.</p>' },
      { term: 'Re-render', alias: ['rerender'], def: 'Calling a component function again to recompute its output.', purpose: 'Reflect new props/state.', how: 'Triggered by its own state change, parent re-render, or context change.', example: 'Parent state change re-renders all children by default.', related: 'React.memo', deep: '<p>React.memo skips re-rendering a component when its props are shallowly equal; useMemo/useCallback keep references stable.</p>' },
      { term: 'Fiber', def: 'React’s internal data structure and reconciler (since v16) representing units of work.', purpose: 'Incremental, interruptible rendering and priorities.', how: 'Each element has a fiber linking parent/child/sibling with pending work.', example: 'Typing stays responsive while a large list re-renders (concurrent rendering).', related: 'Concurrent React', deep: '<p>React keeps a current tree and a work-in-progress tree, swapping them at commit (double buffering).</p>' }
    ],
    G: function () {
      const old = [{ id: 'm', text: 'Milk' }, { id: 'e', text: 'Eggs' }, { id: 'b', text: 'Bread' }];
      const nw = [{ id: 't', text: 'Tea' }].concat(old);
      const idx = VCS.reconcile(old, nw, false), key = VCS.reconcile(old, nw, true);
      const count = ops => ops.filter(o => o.op !== 'keep' && o.op !== 'move').length;
      const fmt = ops => ops.map(o => o.op === 'update' ? `li[${o.at}]: update text "${o.from}" → "${o.to}"` : o.op === 'insert' ? `insert <li>${o.text}</li> at ${o.at}` : o.op === 'remove' ? `remove <li>${o.text}</li>` : o.op === 'move' ? `keep "${o.text}" (was position ${o.from}, now ${o.at}) — no change needed` : `keep li[${o.at}] "${o.text}"`).join('\n');
      return {
        intro: 'List [Milk, Eggs, Bread] becomes [Tea, Milk, Eggs, Bread]. Each row also holds an uncontrolled &lt;input&gt; where the user typed a note next to “Milk”. Reconciliation results computed live.',
        steps: [
          ['The component', '<pre><code>function ShoppingList({ items }) {\n  return &lt;ul&gt;{items.map((it, i) =&gt;\n    &lt;li key={/* i or it.id */}&gt;{it.text} &lt;input placeholder="note" /&gt;&lt;/li&gt;)}\n  &lt;/ul&gt;;\n}</code></pre>'],
          ['key = index', `<div class="calc">${fmt(idx)}\n→ DOM writes: <span class="bad">${count(idx)}</span></div><p>The note typed in row 0 (“Milk”) stays in row 0 — which now says “Tea”. <b>Bug.</b></p>`],
          ['key = id', `<div class="calc">${fmt(key)}\n→ DOM writes: <span class="ok">${count(key)}</span></div><p>The existing rows (and their inputs) are kept and shifted; only a new &lt;li&gt; for Tea is inserted. The note stays with Milk.</p>`]
        ],
        result: `<p>Index keys: <b>${count(idx)}</b> DOM operations and misplaced input state. Id keys: <b>${count(key)}</b> operation and correct state.</p>`,
        interpret: 'Keys are identity. With stable ids React can tell “a new item was added at the top” from “every item changed”.',
        tryit: ['The list [A, B, C] (keys a, b, c) is reordered to [C, A, B]. With id keys, which DOM nodes are created or destroyed?', '<p><b>None</b>: all three keys still exist, so React keeps the nodes and only moves them (one move of C to the front).</p>']
      };
    },
    H: {
      tables: [{ title: 'Direct DOM manipulation vs React', head: ['Aspect', 'Imperative DOM (vanilla/jQuery)', 'React (declarative)'], rows: [['You write', 'Step-by-step mutations', 'What the UI should look like for a state'], ['Keeping UI in sync', 'Manual, error-prone', 'Automatic via re-render + reconcile'], ['Performance', 'Can be optimal if hand-tuned', 'Good by default; tune with memo/keys'], ['State location', 'Often in the DOM itself', 'In component state/props']] }, { title: 'Key choices', head: ['Key', 'Stable across renders?', 'Safe for reorder/insert?', 'Use when'], rows: [['Database id', 'Yes', 'Yes', 'Almost always'], ['Array index', 'Only if list never reorders/filters', 'No', 'Static, never-changing lists'], ['Math.random()', 'No — new every render', 'No (remounts everything)', 'Never']] }],
      choose: { options: ['Stable id key', 'Index key', 'Change key to reset'], questions: [['Can items be inserted, removed or reordered?', [3, 0, 0], [1, 2, 0], 'Dynamic lists need stable ids.'], ['Do rows hold local state (inputs, focus, animations)?', [3, 0, 0], [1, 1, 0], 'State must follow the item.'], ['Do you want to deliberately reset a component’s state?', [0, 0, 3], [1, 1, 0], 'A new key remounts the component.']] }
    },
    I: {
      adv: [['Declarative', 'UI = f(state); easier reasoning.'], ['Efficient updates', 'Minimal DOM mutations.'], ['Component reuse', 'Composable building blocks.'], ['Ecosystem', 'Next.js, React Native, tooling.']],
      dis: [['Unnecessary re-renders', 'Parents re-render children by default.'], ['Learning curve', 'Hooks, effects, keys, memoisation.'], ['Abstraction overhead', 'Element trees and diffing cost CPU.'], ['Bundle size', 'Library + app code shipped to clients.']],
      lim: [['Very high-frequency updates (games, 60fps canvas)', 'Use canvas/WebGL directly.'], ['Static content sites', 'Plain HTML or SSG may be simpler.'], ['Huge lists', 'Need virtualisation (render only visible rows).']],
      apps: [['Meta', 'Facebook, Instagram web.'], ['Netflix', 'TV and web UI.'], ['Airbnb', 'Booking interface.'], ['Discord', 'Desktop/web client.'], ['React Native', 'iOS/Android apps from React components.']]
    },
    J: {
      defs: [['Virtual DOM', `A ${kw('lightweight JavaScript representation')} of the UI (element tree) that React ${kw('diffs')} to compute ${kw('minimal DOM updates')}.`], ['Reconciliation', `React’s ${kw('diffing')} process using ${kw('element type')} and ${kw('keys')} heuristics.`], ['Key', `A ${kw('stable unique identifier')} for list items among siblings.`]],
      two: [['Why should array indexes not be used as keys for dynamic lists?', '<p>Indexes change when items are inserted/reordered, so React <mark class="kw">mismatches items</mark>, causing extra DOM work and <mark class="kw">state attached to the wrong item</mark>.</p>'], ['Name React’s two update phases.', '<p><mark class="kw">Render</mark> (compute changes) and <mark class="kw">commit</mark> (apply to DOM).</p>'], ['What happens when an element’s type changes from div to span?', '<p>React <mark class="kw">unmounts the old subtree</mark> and mounts a new one; state is lost.</p>']],
      five: [['Explain how React updates the UI after setState.', '<p>Schedule → render (call components) → new element tree → reconcile with old (type/key rules) → commit DOM mutations → paint → effects. Diagram from Section C.</p>'], ['Explain the role of keys with an example.', '<p>Use the Tea-prepend example (Section G): index keys → 4 ops + misplaced input; id keys → 1 insert, state preserved.</p>']],
      ten: [['Explain React’s rendering model, the virtual DOM and the reconciliation algorithm, including keys and performance optimisations.', '<p>Introduction (declarative UI) → components, JSX, elements → render vs commit → diff heuristics → keys with worked example → re-render causes & memoisation → Fiber/concurrency → limitations → conclusion.</p>']],
      compare: [['Compare imperative DOM manipulation with React’s declarative model.', '<p>Use the Section H table.</p>']],
      numerical: [['A list of 1,000 rows is prepended with 1 new row. Estimate DOM text updates with index keys vs id keys (all texts differ).', '<div class="calc">index keys: every existing position shows a different item → 1,000 updates + 1 insert = <span class="hl">1,001</span> DOM ops\nid keys: <span class="hl">1</span> insert</div>']],
      marks: '<ul class="mb-0"><li>Render/commit & virtual DOM: 3.</li><li>Diff heuristics: 3.</li><li>Keys with example: 2.</li><li>Optimisations: 2.</li></ul>',
      keywords: ['component', 'JSX', 'virtual DOM', 'element tree', 'state', 'props', 're-render', 'reconciliation', 'diffing', 'keys', 'render phase', 'commit phase', 'Fiber']
    },
    K: [
      { t: 'order', q: 'Order a React update.', o: ['Event calls setState', 'React schedules a render', 'Component functions run and return new elements', 'Reconciler diffs old and new trees', 'DOM mutations are committed', 'Effects run'], why: 'Render (pure) then commit, then effects.' },
      { t: 'mcq', q: 'What does React do when a child changes from <Profile/> to <Settings/> at the same position?', o: ['Updates Profile’s props', 'Unmounts Profile and mounts Settings', 'Keeps both', 'Throws an error'], a: 1, why: 'Different component type ⇒ replace subtree (state lost).', no: ['Only for same type.', null, 'No.', 'Valid.'] },
      { t: 'tf', q: 'True or false: re-rendering a component always changes the real DOM.', a: false, why: 'False. If the new elements equal the old ones, reconciliation produces no DOM mutations.' },
      { t: 'fill', q: 'The special prop that identifies list items across renders is ____.', a: ['key'], why: 'Keys must be stable and unique among siblings.' },
      { t: 'num', q: 'With index keys, prepending 1 item to a 5-item list (all different texts) causes how many DOM operations?', a: 6, tol: 0, why: '5 text updates + 1 insert.' },
      { t: 'scn', q: 'After sorting a list, typed values in row inputs appear next to the wrong items. Fix?', o: ['Use key={Math.random()}', 'Use stable ids as keys', 'Remove keys', 'Use index keys'], a: 1, why: 'State follows keys.', no: ['Remounts everything each render.', null, 'React falls back to index.', 'Causes the bug.'] },
      { t: 'match', q: 'Match the situation to React’s action.', o: [['Same type, new props', 'Update in place'], ['Different type', 'Replace subtree'], ['New key appears', 'Insert'], ['Key disappears', 'Remove'], ['Same key, new position', 'Move']], why: 'Reconciliation rules.' },
      { t: 'mcq', q: 'Which tool prevents re-rendering a child whose props did not change?', o: ['useEffect', 'React.memo', 'key={index}', 'setState'], a: 1, why: 'Shallow prop comparison skips re-render.', no: ['Runs side effects.', null, 'Unrelated.', 'Triggers renders.'] },
      { t: 'tf', q: 'True or false: the render phase should not cause side effects like network calls.', a: true, why: 'Rendering must be pure; side effects go in effects or event handlers.' },
      { t: 'mcq', q: 'Why is touching the real DOM considered expensive?', o: ['It is written in Java', 'It can trigger style recalculation, layout and paint', 'It needs a server', 'It is immutable'], a: 1, why: 'DOM changes can force the browser to recompute layout and repaint.', no: ['No.', null, 'No.', 'No.'] }
    ],
    L: { scenario: 'A teammate asks why React complains “each child in a list should have a unique key” and whether using the array index is fine.', model: '<p>“React redraws your component as a new tree of elements and then <b>diffs</b> it with the previous tree to change only what’s needed in the real page. For lists it needs to know which item is which between renders — that’s what the <b>key</b> is. If you use the index and add an item at the top, every item’s index shifts, so React thinks every row changed: it rewrites them all, and anything stored in a row — like text typed in an input — stays at the old position, next to the wrong item. With a stable id, React sees one new key, inserts one row and keeps the rest. Index keys are only OK for lists that never change order or length.”</p>', checklist: ['Re-render produces new element tree', 'Reconciliation diffs old vs new', 'Keys give identity to list items', 'Index keys break on insert/reorder', 'Extra DOM work + misplaced state', 'Use stable ids'] },
    M: {
      myths: [['The virtual DOM makes React faster than any hand-written code.', 'It makes good performance the default; hand-tuned DOM code can be faster.', ''], ['Re-render = DOM update.', 'Re-render may produce no DOM changes.', ''], ['Index keys are fine for any list.', 'Only for static lists.', ''], ['React diffs everything perfectly.', 'It uses O(n) heuristics (type, keys).', ''], ['setState updates the DOM immediately.', 'It schedules a render; DOM updates in the commit phase.', '']],
      sheet: { def: 'React re-renders components into an element tree, reconciles it with the previous tree, and commits minimal DOM changes.', flow: 'event → setState → schedule → render (call components) → new elements → reconcile (type, key) → commit DOM → paint → effects', points: ['Different type ⇒ remount; same type ⇒ update.', 'Keys = identity for list children.', 'Index keys break on insert/reorder.', 'Render is pure; commit mutates.', 'React.memo/useMemo reduce re-renders.'], keywords: ['virtual DOM', 'reconciliation', 'keys', 'render phase', 'commit phase'] }
    }
  });
})();
