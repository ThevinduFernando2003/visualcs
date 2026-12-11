/* VisualCS simulation — hook slots, renders, dependency checks, effects, batching and stale closures */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('react-hooks', function (kit) {
    const box = kit.h('div', { style: 'padding:.5rem .7rem' }); kit.stage.appendChild(box);
    const code = ['function Counter() {', '  const [count, setCount] = useState(0);', '  const [step, setStep] = useState(1);', '  useEffect(() => {', '    document.title = `Count: ${count}`;', '    return () => log(`cleanup ${count}`);', '  }, [count]);', '  return <button onClick={inc}>{count}</button>;', '}'];
    const S = (o) => Object.assign({ line: -1, slots: null, dom: null, title: '(untitled)', log: [], queue: [], deps: null, note: '' }, o);
    const base = [
      S({ s: 0, t: 'Render 1: call Counter()', x: 'React calls the function. <code>useState(0)</code> finds no slot yet, so it creates slot 0 = 0.', line: 1, slots: [0], render: 1 }),
      S({ s: 0, t: 'Render 1: second hook', x: '<code>useState(1)</code> creates slot 1 = 1. Order matters: this is hook #2.', line: 2, slots: [0, 1], render: 1 }),
      S({ s: 0, t: 'Render 1: useEffect is recorded, not run', x: 'The effect function and its deps [0] are stored in slot 2. Nothing runs yet — rendering must stay pure.', line: 6, slots: [0, 1, '[0]'], render: 1 }),
      S({ s: 1, t: 'Commit, then effect runs', x: 'React commits &lt;button&gt;0&lt;/button&gt;, the browser paints, then the effect runs: title = “Count: 0”.', line: 4, slots: [0, 1, '[0]'], dom: 0, title: 'Count: 0', log: ['effect → title "Count: 0"'], render: 1 }),
      S({ s: 2, t: 'Click: setCount(count + step)', x: 'The handler belongs to render 1, where count = 0 and step = 1. It calls setCount(1): the update is <b>queued</b>; count in render 1 is still 0.', line: 7, slots: [0, 1, '[0]'], dom: 0, title: 'Count: 0', queue: ['set 1'], log: ['effect → title "Count: 0"'], render: 1 }),
      S({ s: 3, t: 'Render 2: hooks read their slots in order', x: 'Counter() runs again. useState #1 returns 1 (after applying the queue); useState #2 returns 1. Same order as before, so each hook finds its own slot.', line: 1, slots: [1, 1, '[0]'], dom: 0, title: 'Count: 0', log: ['effect → title "Count: 0"'], render: 2 }),
      S({ s: 4, t: 'Compare dependencies: [1] vs [0]', x: 'After committing &lt;button&gt;1&lt;/button&gt;, React compares deps with Object.is: 1 ≠ 0 → run the old cleanup (which still sees count = 0), then the new effect.', line: 6, slots: [1, 1, '[1]'], dom: 1, title: 'Count: 1', log: ['effect → title "Count: 0"', 'cleanup 0', 'effect → title "Count: 1"'], render: 2 }),
      S({ s: 5, t: 'Buggy: setCount(count + 1) three times', x: 'In render 2, count = 1. All three calls compute 1 + 1 = 2. Updates are <b>batched</b>: one render, count = 2 — not 4. Each call read the same stale snapshot.', line: 7, slots: [1, 1, '[1]'], dom: 1, title: 'Count: 1', queue: ['set 2', 'set 2', 'set 2'], log: ['…', 'effect → title "Count: 1"'], render: 2 }),
      S({ s: 5, t: 'Render 3 (one batched render)', x: 'Queue applied: 2, 2, 2 → count = 2. Deps [2] ≠ [1] → cleanup 1, effect runs.', line: 1, slots: [2, 1, '[2]'], dom: 2, title: 'Count: 2', log: ['…', 'cleanup 1', 'effect → title "Count: 2"'], render: 3 }),
      S({ s: 5, t: 'Fix: setCount(c => c + 1) three times', x: 'Functional updates are applied to the latest queued value: 2 → 3 → 4 → 5. Still one batched render.', line: 7, slots: [2, 1, '[2]'], dom: 2, title: 'Count: 2', queue: ['c=>c+1', 'c=>c+1', 'c=>c+1'], log: ['…', 'effect → title "Count: 2"'], render: 3 }),
      S({ s: 5, t: 'Render 4: count = 5', x: 'One render, correct result. Deps [5] ≠ [2] → cleanup 2, effect → “Count: 5”.', line: 1, slots: [5, 1, '[5]'], dom: 5, title: 'Count: 5', log: ['…', 'cleanup 2', 'effect → title "Count: 5"'], render: 4 })
    ];
    const broken = [S({ s: 3, t: 'What if: a conditional hook', x: 'Suppose <code>if (count &gt; 0) { const [x] = useState(9) }</code> appears before useState(1). In this render an extra hook runs first, so <b>step</b> reads the slot that belonged to the new hook and the effect reads step’s slot — values are scrambled (React throws “Rendered more hooks than during the previous render”). Hooks must be called unconditionally, in the same order.', line: 2, slots: [1, '9?', '1?', '[1]?'], dom: 1, title: 'Count: 1', log: ['Error: Rendered more hooks than during the previous render'], render: 2 })];
    let frames = base.slice();
    function render(i, f) {
      const codeHtml = `<pre style="margin:0"><code>${code.map((l, k) => `<span style="display:block;${k === f.line ? 'background:var(--tp-soft);outline:1px solid var(--tp)' : ''}">${VCS.esc(l)}</span>`).join('')}</code></pre>`;
      const slots = f.slots ? f.slots.map((v, k) => `<tr><td>slot ${k}</td><td>${['useState (count)', 'useState (step)', 'useEffect deps'][k] || 'hook ' + k}</td><td class="num"><b>${v}</b></td></tr>`).join('') : '';
      box.innerHTML = `<div class="grid g-2"><div>${codeHtml}</div><div>
        <div class="sim-cap">Render #${f.render} · hook slots stored on the component’s fiber</div><div class="table-wrap"><table class="data"><tbody>${slots || '<tr><td class="faint">no slots yet</td></tr>'}</tbody></table></div>
        <div class="grid g-2"><div class="stat"><div class="k">DOM</div><div class="v">${f.dom === null ? '—' : `&lt;button&gt;${f.dom}&lt;/button&gt;`}</div></div><div class="stat"><div class="k">document.title</div><div class="v" style="font-size:.9rem">${f.title}</div></div></div>
        <div class="sim-cap mt-1">Update queue</div><div class="row">${f.queue.length ? f.queue.map(q => `<span class="chip warn">${q}</span>`).join('') : '<span class="faint">empty</span>'}</div>
        <div class="sim-cap mt-1">Effect log</div><div class="calc">${f.log.join('\n') || '—'}</div></div></div>`;
    }
    kit.caption('What if…');
    kit.button('🐞 setCount(count+1) ×3', () => { kit.setFrames(frames); kit.goTo(7); });
    kit.button('✅ setCount(c => c+1) ×3', () => { kit.setFrames(frames); kit.goTo(9); });
    kit.button('⚠ Conditional hook', () => { frames = base.concat(broken); kit.setFrames(frames); kit.goTo(frames.length - 1); });
    return { frames, render };
  });
})();
