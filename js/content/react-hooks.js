/* VisualCS content — React state & hooks (sections A–M). Simulation: js/viz/react-hooks.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  VCS.defineTopic('react-hooks', {
    tagline: 'Each render is a <b>snapshot</b>: hooks like <code>useState</code> read values from slots React stores <b>per component, in call order</b>. Setting state schedules a new render; <code>useEffect</code> runs after commit when its <b>dependencies</b> change.',
    A: {
      what: 'Hooks are functions (useState, useEffect, useRef, useMemo, useContext…) that let function components keep state and run side effects. React stores each component’s hook values in an ordered list and hands them back on every render.',
      why: 'Before hooks (2019, React 16.8), state and lifecycle logic required class components, leading to duplicated logic across componentDidMount/DidUpdate and hard-to-share stateful behaviour. Hooks made stateful logic composable via custom hooks.',
      problem: 'Keep data between renders, trigger re-renders when it changes, and synchronise with external systems (APIs, timers, document title) — in plain functions.',
      where: 'Every modern React codebase: forms (useState), data fetching (useEffect or libraries like React Query), DOM refs (useRef), global state (useContext/useReducer), React Native apps.',
      happens: 'On render React walks the component’s hook list in order: useState returns the stored value and a setter; useEffect records the effect and its dependency array. After commit, React compares dependencies with the previous render and runs (and cleans up) changed effects. Calling a setter queues an update and triggers another render.',
      model: '<b>A flip-book.</b> Each render is a separate drawn page with its own fixed values. Event handlers drawn on page 3 see page 3’s values — to change the picture you ask for a new page (setState).',
      outcomes: ['Explain how useState persists values between renders via ordered hook slots.', 'Predict renders and values after setState, including batching.', 'Explain stale closures and fix them with functional updates.', 'Predict when useEffect runs and when its cleanup runs.', 'Apply the Rules of Hooks and explain why they exist.']
    },
    B: {
      title: 'A flip-book animation',
      story: 'Each page of a flip-book is drawn once and never changes. To animate, you draw the next page with slightly different values. A note written on page 3 (“add one to the counter you see”) always refers to page 3’s counter — even if you read the note later.',
      life: [['📄', 'A page', 'One render.'], ['🔢', 'Number drawn on the page', 'State value for that render.'], ['✏️', 'Drawing the next page', 'setState → re-render.'], ['📝', 'Note written on page 3', 'Event handler closure.'], ['📚', 'Page numbering', 'Hook call order.']],
      tech: [['🗃️', 'Hook list (per component instance)', 'Slots: [count, step, effect…].'], ['🎣', 'useState', 'Returns [value, setter].'], ['⚡', 'useEffect', 'Side effect after commit, with deps.'], ['🔁', 'Re-render', 'Function runs again with new values.'], ['🧹', 'Cleanup', 'Function returned by the effect.']],
      map: [['Page values', 'State snapshot', 'State is per component instance; two <Counter/>s have separate slots.'], ['Note referring to page 3', 'Stale closure', 'Handlers capture the values of the render that created them.'], ['Page numbering', 'Hooks matched by call order', 'Calling hooks conditionally shifts the numbering — React would read the wrong slot.']],
      reality: 'React batches multiple state updates inside the same event (and, since React 18, in timeouts and promises too) into one render. Effects run after the browser paints (useLayoutEffect runs before paint).'
    },
    C: {
      intro: 'What React keeps for one <code>&lt;Counter/&gt;</code> instance.',
      math: `<pre><code>function Counter() {
  const [count, setCount] = useState(0);      // hook slot 0
  const [step, setStep]   = useState(1);      // hook slot 1
  useEffect(() =&gt; {                           // hook slot 2
    document.title = \`Count: \${count}\`;
    return () =&gt; console.log('cleanup', count);
  }, [count]);                                // dependency array
  return &lt;button onClick={() =&gt; setCount(count + step)}&gt;{count}&lt;/button&gt;;
}</code></pre>`,
      diagram: {
        w: 1100, h: 260, title: 'Hooks lifecycle', desc: 'React calls the component; each hook reads its slot in order; the component returns elements; React commits DOM changes; then compares effect dependencies and runs cleanups and changed effects; setState from an event queues an update and starts another render.',
        nodes: [['call', 20, 90, 160, 80, 'Call Counter()', 'render N', 'p'], ['slots', 210, 30, 200, 200, 'Hook slots (fiber)', '0: count · 1: step · 2: effect+deps', 'amber'], ['ret', 440, 90, 160, 80, 'Return JSX', 'snapshot of values', 'blue'], ['commit', 630, 90, 150, 80, 'Commit DOM', '', 'green'], ['eff', 810, 30, 270, 80, 'Effects', 'deps changed? cleanup old, run new', 'pink'], ['ev', 810, 150, 270, 80, 'Event → setCount', 'queue update → render N+1', 'red']],
        edges: [['call', 'slots', 'read in order'], ['slots', 'ret', ''], ['ret', 'commit', ''], ['commit', 'eff', ''], ['ev', 'call', 're-render', { via: [[945, 250], [100, 250]], dash: true }]]
      },
      legend: [['amber', 'Persistent hook state'], ['p', 'Render'], ['pink', 'Effects']]
    },
    D: {
      intro: 'Step through renders of the Counter. Watch the hook slots, the rendered button, the dependency comparison and the effect log. Then try the “+1 three times” bug (stale closure) and its fix.',
      whatif: 'Press <b>setCount(count + 1) ×3</b>: all three read the same snapshot, so the count only goes up by 1. Press <b>functional updates ×3</b>: each update receives the latest queued value — +3. Press <b>Conditional hook</b> to see why hooks must not be called inside an if.',
      reality: 'StrictMode in development runs effects twice on mount (mount → cleanup → mount) to surface missing cleanups.'
    },
    E: [
      ['First render: initialise slots', 'useState(0), useState(1) create slots 0 and 1; useEffect records the effect and deps [0].', 'React needs per-instance storage that survives between calls.', 'React fiber hook list', 'Initial values', 'Slots + elements', 'Commit.'],
      ['Commit, then run effects', 'DOM shows 0; after paint the effect runs (title = “Count: 0”).', 'Side effects must not run during render.', 'Commit phase + effect scheduler', 'Effect list', 'Title updated', 'Wait for an event.'],
      ['setState queues an update', 'Clicking calls setCount(0 + 1); React queues it and schedules a render.', 'Rendering is how state changes become visible.', 'Update queue', 'New value', 'Pending render', 'Re-render.'],
      ['Re-render reads slots in order', 'Counter() runs again; useState returns 1 from slot 0 and 1 from slot 1.', 'Order identifies each hook — hence the Rules of Hooks.', 'Hook list', 'Stored values', 'New snapshot', 'Compare deps.'],
      ['Dependency comparison', 'Deps [1] vs previous [0] differ → run cleanup of the old effect, then the new effect.', 'Avoid redundant work; keep external systems in sync.', 'Effect scheduler (Object.is)', 'Old + new deps', 'Cleanup + effect', 'Next event.'],
      ['Batching and stale closures', 'Several setCount(count+1) in one handler all see the same count; functional updates setCount(c => c+1) chain correctly.', 'Each render’s handlers capture that render’s values.', 'Closures + update queue', 'Multiple updates', 'Correct final state', 'Done.']
    ],
    F: [
      { term: 'useState', def: 'Hook returning a state value and a setter for a component instance.', purpose: 'Persist data between renders and trigger re-renders.', how: 'const [v, setV] = useState(initial); setV(next) or setV(prev => next).', example: 'const [count, setCount] = useState(0);', related: 'useReducer', deep: '<p>Setting state to the same value (Object.is) bails out of re-rendering. Lazy initialisation: useState(() => expensive()).</p>' },
      { term: 'useEffect', def: 'Hook for side effects after rendering, re-run when dependencies change.', purpose: 'Synchronise with external systems (APIs, subscriptions, timers, DOM title).', how: 'useEffect(fn, deps); fn may return a cleanup.', example: 'Fetch user when userId changes.', related: 'Cleanup, dependency array', deep: '<p>No deps → runs after every render; [] → only after mount (cleanup on unmount); [a, b] → when a or b change. Missing deps cause stale data bugs — use the exhaustive-deps lint rule.</p>' },
      { term: 'Dependency array', alias: ['deps', 'dependencies'], def: 'List of values an effect (or memo) depends on.', purpose: 'Decide when to re-run.', how: 'Compared element-wise with Object.is against the previous render.', example: '[count] — run when count changes.', related: 'useMemo, useCallback', deep: '<p>Objects/functions created during render are new every time, so they always “change” unless memoised.</p>' },
      { term: 'Stale closure', alias: ['closure', 'snapshot'], def: 'A function that captured variables from an older render and keeps using those old values.', purpose: 'Common source of hook bugs.', how: 'Handlers/effects see the state of the render that created them.', example: 'setCount(count + 1) three times → +1 only.', related: 'Functional updates', deep: '<p>Fixes: functional updates, correct dependency arrays, or useRef for mutable latest values.</p>' },
      { term: 'Batching', def: 'Grouping several state updates into a single re-render.', purpose: 'Performance and consistent UI.', how: 'Updates in the same event are queued then processed together (automatic batching in React 18).', example: 'setA(1); setB(2); → one render.', related: 'Update queue', deep: '<p>flushSync can force a synchronous update when absolutely needed.</p>' },
      { term: 'Rules of Hooks', alias: ['rules of hooks'], def: 'Only call hooks at the top level of React functions — not inside conditions, loops or nested functions.', purpose: 'Guarantee the same call order every render.', how: 'React matches hooks to slots by call index.', example: 'if (x) useState() breaks slot alignment.', related: 'Custom hooks', deep: '<p>Custom hooks (functions starting with “use”) can call other hooks, letting you share stateful logic.</p>' },
      { term: 'useRef & useMemo', alias: ['useref', 'usememo', 'usecallback'], def: 'useRef holds a mutable value that persists without causing renders; useMemo/useCallback cache computed values/functions between renders.', purpose: 'Access DOM nodes, keep latest values, avoid expensive recomputation.', how: 'ref.current = …; useMemo(() => compute(a), [a]).', example: 'inputRef.current.focus().', related: 'Performance', deep: '<p>Changing ref.current does not trigger a re-render — do not use refs for data that should appear in the UI.</p>' }
    ],
    G: {
      intro: 'Trace the Counter for three user actions. step = 1 throughout.',
      steps: [
        ['Render 1 (mount)', '<div class="calc">slots: [count=0, step=1, effect deps=[0]]\nDOM: &lt;button&gt;0&lt;/button&gt;\nafter paint: effect runs → title "Count: 0"</div>'],
        ['Click: setCount(count + step) → render 2', '<div class="calc">handler from render 1 computes 0 + 1 = 1\nslots: [count=1, step=1, deps=[1]]  ([1] ≠ [0])\neffects: cleanup logs "cleanup 0", then title "Count: 1"</div>'],
        ['Handler calling setCount(count + 1) three times', '<div class="calc">render 2 snapshot: count = 1\nqueue: [set 2, set 2, set 2]  (each used count = 1)\nbatched → one render, count = <span class="bad">2</span>  (not 4)</div>'],
        ['Fix: setCount(c => c + 1) three times', '<div class="calc">queue: [c=>c+1, c=>c+1, c=>c+1] applied to 2 → 3 → 4 → 5\none render, count = <span class="ok">5</span></div>'],
        ['Effect runs per changed render', '<div class="calc">renders: 1 (mount), 2, 3 (batched), 4 (batched)\neffects ran: 4 times; cleanups ran: 3 times (before each re-run)</div>']
      ],
      result: '<p>Final count 5 after mount, one click, a buggy triple-increment (+1) and a correct triple-increment (+3). Each batch produced exactly one render.</p>',
      interpret: 'State is a snapshot per render; updates are queued. Use functional updates when the next state depends on the previous one.',
      tryit: ['useEffect(() => { … }, []) — when does it run and when does its cleanup run?', '<p>It runs once after the first commit (mount). Its cleanup runs when the component unmounts. (In development StrictMode it runs mount → cleanup → mount once to test cleanup.)</p>']
    },
    H: {
      tables: [{ title: 'Class lifecycle vs hooks', head: ['Need', 'Class component', 'Function + hooks'], rows: [['State', 'this.state / this.setState', 'useState / useReducer'], ['After mount', 'componentDidMount', 'useEffect(fn, [])'], ['After update', 'componentDidUpdate', 'useEffect(fn, [deps])'], ['Before unmount', 'componentWillUnmount', 'cleanup returned from useEffect'], ['Shared logic', 'HOCs / render props', 'Custom hooks']] }, { title: 'useState vs useRef vs useReducer', head: ['Hook', 'Persists?', 'Triggers re-render?', 'Use for'], rows: [['useState', 'Yes', 'Yes', 'Values shown in UI'], ['useRef', 'Yes', 'No', 'DOM refs, timers, latest value'], ['useReducer', 'Yes', 'Yes', 'Complex state transitions']] }],
      choose: { options: ['useState', 'useRef', 'useReducer'], questions: [['Must the UI update when it changes?', [3, 0, 2], [0, 3, 0], 'Only state triggers renders.'], ['Is state complex with many related transitions?', [0, 0, 3], [2, 0, 0], 'Reducers centralise transition logic.'], ['Do you need a DOM node or timer id between renders?', [0, 3, 0], [1, 0, 1], 'Refs hold mutable values without rendering.']] }
    },
    I: {
      adv: [['Composable logic', 'Custom hooks reuse stateful behaviour.'], ['Less boilerplate', 'No classes or this-binding.'], ['Co-located effects', 'Setup and cleanup together.'], ['Predictable snapshots', 'Each render is consistent.']],
      dis: [['Stale closures', 'Subtle bugs with old values.'], ['Dependency arrays', 'Easy to get wrong.'], ['Rules to follow', 'No conditional hooks.'], ['Effect overuse', 'Derived data often doesn’t need effects.']],
      lim: [['Data fetching at scale', 'Prefer libraries (React Query, SWR) or framework loaders.'], ['Global complex state', 'Consider context + reducer or a state library.'], ['Class-only APIs', 'Error boundaries still need classes.']],
      apps: [['Forms', 'Controlled inputs with useState.'], ['Data fetching', 'useEffect or data libraries.'], ['Subscriptions', 'WebSocket listeners with cleanup.'], ['Animations', 'useRef for frame ids.'], ['Theming/auth', 'useContext.']]
    },
    J: {
      defs: [['Hook', `A function starting with ${kw('use')} that lets ${kw('function components')} use ${kw('state')} and ${kw('side effects')}.`], ['useEffect', `Runs ${kw('side effects after commit')}, re-running when its ${kw('dependency array')} changes, with optional ${kw('cleanup')}.`], ['Stale closure', `A function using ${kw('values from an earlier render')}.`]],
      two: [['Why must hooks not be called conditionally?', '<p>React identifies hooks by <mark class="kw">call order</mark>; skipping one shifts all later slots.</p>'], ['When does useEffect(fn, []) run?', '<p>Once <mark class="kw">after mount</mark>; cleanup on <mark class="kw">unmount</mark>.</p>'], ['How do you fix setCount(count + 1) called repeatedly?', '<p>Use a <mark class="kw">functional update</mark>: setCount(c => c + 1).</p>']],
      five: [['Explain how useState preserves state across renders.', '<p>Per-instance hook list on the fiber; slots by call order; first render initialises, later renders read; setter queues update and schedules render; snapshot semantics.</p>'], ['Explain useEffect’s dependency array with examples.', '<ul><li>No array → every render.</li><li>[] → mount only.</li><li>[x] → when x changes (Object.is).</li><li>Cleanup runs before re-run and on unmount.</li><li>Missing deps → stale data.</li></ul>']],
      ten: [['Explain React hooks: how state is stored, how re-renders and batching work, how effects and cleanups are scheduled, and common pitfalls, with a traced example.', '<p>Introduction → hook list model → useState and update queue → render snapshots and closures → batching → useEffect timing and deps → cleanup → Rules of Hooks → traced Counter example (Section G) → pitfalls and fixes → conclusion.</p>']],
      compare: [['Compare class lifecycle methods with hooks.', '<p>Use the Section H table.</p>']],
      numerical: [['count = 3. A click handler runs setCount(count + 2); setCount(c => c * 2); setCount(count + 1). What is the final count after the batched render?', '<div class="calc">queue on base 3: set 5 → (c×2) = 10 → set 4 (uses snapshot 3 + 1)\nfinal count = <span class="hl">4</span></div>']],
      marks: '<ul class="mb-0"><li>Hook list & useState: 3.</li><li>Re-render & batching: 2.</li><li>useEffect & deps & cleanup: 3.</li><li>Pitfalls & rules: 2.</li></ul>',
      keywords: ['hooks', 'useState', 'useEffect', 'dependency array', 'cleanup', 're-render', 'state snapshot', 'stale closure', 'functional update', 'batching', 'Rules of Hooks', 'useRef']
    },
    K: [
      { t: 'num', q: 'count = 0. A handler calls setCount(count + 1) three times. Final count?', a: 1, tol: 0, why: 'All three use the snapshot value 0 → set 1 three times.' },
      { t: 'num', q: 'count = 0. A handler calls setCount(c => c + 1) three times. Final count?', a: 3, tol: 0, why: 'Functional updates chain: 0→1→2→3.' },
      { t: 'mcq', q: 'useEffect(fn, [userId]) runs…', o: ['Every render', 'Only on mount', 'After commit whenever userId changes (and on mount)', 'Before render'], a: 2, why: 'Dependencies are compared with the previous render.', no: ['That is no array.', 'That is [].', null, 'Effects run after commit.'] },
      { t: 'tf', q: 'True or false: changing ref.current triggers a re-render.', a: false, why: 'False. Refs are mutable boxes outside the render cycle.' },
      { t: 'fill', q: 'Hooks must always be called in the same ____ on every render.', a: ['order'], why: 'React maps hooks to slots by call order.' },
      { t: 'scn', q: 'A setInterval in useEffect(…, []) always logs count = 0. Why?', o: ['Interval is broken', 'The effect’s closure captured count from the first render (stale closure)', 'count is a ref', 'Batching'], a: 1, why: 'Add count to deps (re-create interval) or use a functional update/ref.', no: ['No.', null, 'It is state.', 'Not batching.'] },
      { t: 'order', q: 'Order what happens after a click calls setCount.', o: ['Update is queued', 'Component function re-runs', 'useState returns the new value', 'DOM is committed', 'Effect cleanups run, then changed effects run'], why: 'Queue → render → commit → effects.' },
      { t: 'match', q: 'Match hook to purpose.', o: [['useState', 'State that re-renders'], ['useEffect', 'Side effects after commit'], ['useRef', 'Mutable value without re-render'], ['useMemo', 'Cache a computed value'], ['useContext', 'Read shared context']], why: 'Core hooks.' },
      { t: 'mcq', q: 'What breaks if you write if (loggedIn) { useState(…) } ?', o: ['Nothing', 'Later hooks read the wrong slots when loggedIn changes', 'Only performance', 'TypeScript errors only'], a: 1, why: 'Hook order shifts between renders.', no: ['It breaks.', null, 'Correctness, not speed.', 'Runtime bug.'] },
      { t: 'tf', q: 'True or false: an effect’s cleanup runs before the effect re-runs.', a: true, why: 'Old effect is cleaned up, then the new one runs.' }
    ],
    L: { scenario: 'A teammate is confused: “I called setCount(count + 1) three times but the counter only went up by one. Is React broken?”', model: '<p>“React isn’t broken — each render is a <b>snapshot</b>. When your button was rendered, <code>count</code> was, say, 5, and your click handler <b>closed over</b> that 5. Calling <code>setCount(count + 1)</code> three times queues ‘set to 6’ three times; React <b>batches</b> them into one re-render and the result is 6. If the next value depends on the previous one, use a <b>functional update</b>: <code>setCount(c => c + 1)</code>, which React applies to the latest queued value each time, giving 8. The same snapshot idea explains <b>useEffect</b>: it sees the values from the render it belongs to, so list everything it uses in its <b>dependency array</b>.”</p>', checklist: ['Render snapshot / closure', 'Setter queues update', 'Batching into one render', 'Functional update fix', 'useEffect also sees snapshot', 'Dependency array'] },
    M: {
      myths: [['setState changes the variable immediately.', 'It queues an update; the variable in the current render never changes.', ''], ['useEffect runs before the screen updates.', 'It runs after commit (after paint); useLayoutEffect runs before paint.', ''], ['[] means “run on every update”.', '[] means mount/unmount only.', ''], ['Hooks can be called anywhere.', 'Only at the top level of components/custom hooks.', ''], ['Refs re-render the UI.', 'They don’t; use state for visible data.', '']],
      sheet: { def: 'Hooks give function components state and effects; values live in ordered per-instance slots; each render is a snapshot.', flow: 'render: hooks read slots in order → return JSX → commit → effects (cleanup old, run new if deps changed) ; event → setState → queue → batched re-render', points: ['useState → [value, setter]; setter queues & re-renders.', 'Functional updates avoid stale values.', 'useEffect deps: none / [] / [a].', 'Cleanup before re-run and on unmount.', 'Rules of Hooks: top level, same order.'], keywords: ['useState', 'useEffect', 'dependency array', 'stale closure', 'batching'] }
    }
  });
})();
