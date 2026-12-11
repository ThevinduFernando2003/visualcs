/* VisualCS simulation — generator states, suspended frame, output interleaving, list vs generator memory */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('python-generators', function (kit) {
    const code = ['def countdown(n):', '    print("start")', '    while n > 0:', '        yield n', '        n -= 1', '    print("done")'];
    const caller = ['gen = countdown(3)', 'print("created")', 'print(next(gen))', 'print(next(gen))', 'for v in gen: print("loop", v)'];
    const F = (s, t, x, cl, gl, state, n, out, recv) => ({ s, t, x, cl, gl, state, n, out, recv });
    const frames = [
      F(0, 'gen = countdown(3)', 'Calling the generator function returns a generator object. <b>No line of the body has run</b> — not even print("start").', 0, -1, 'GEN_CREATED', 3, [], '—'),
      F(0, 'print("created")', 'The caller keeps running normally.', 1, -1, 'GEN_CREATED', 3, ['created'], '—'),
      F(1, 'next(gen) → body starts', 'The first next() runs the body from the top: prints “start”.', 2, 1, 'GEN_RUNNING', 3, ['created', 'start'], '…'),
      F(1, 'yield 3', 'n = 3 > 0, so <code>yield n</code> hands 3 to the caller and <b>suspends</b> the frame right here.', 2, 3, 'GEN_SUSPENDED', 3, ['created', 'start', '3'], '3'),
      F(2, 'Suspended: state is preserved', 'Between calls nothing runs. The frame keeps n = 3 and the position “after yield”.', 3, 3, 'GEN_SUSPENDED', 3, ['created', 'start', '3'], '3'),
      F(3, 'next(gen) → resume after yield', 'Execution continues on the line after yield: n -= 1 → 2, loop test 2 > 0, yield 2.', 3, 3, 'GEN_SUSPENDED', 2, ['created', 'start', '3', '2'], '2'),
      F(3, 'for loop continues the same generator', 'The for loop calls next(): n becomes 1 → yield 1 → body of loop prints “loop 1”.', 4, 3, 'GEN_SUSPENDED', 1, ['created', 'start', '3', '2', 'loop 1'], '1'),
      F(4, 'Loop ends: print("done"), return', 'next(): n becomes 0, the while ends, “done” is printed and the function returns → StopIteration, which the for loop catches silently.', 4, 5, 'GEN_CLOSED', 0, ['created', 'start', '3', '2', 'loop 1', 'done'], 'StopIteration'),
      Object.assign(F(5, 'Eager list vs lazy generator', '<code>sum([x*x for x in range(10**6)])</code> builds a million-element list first; <code>sum(x*x for x in range(10**6))</code> keeps one value alive at a time.', -1, -1, 'GEN_CLOSED', 0, ['created', 'start', '3', '2', 'loop 1', 'done'], '—'), { mem: true })
    ];
    const box = kit.h('div', { style: 'padding:.5rem .7rem' }); kit.stage.appendChild(box);
    function render(i, f) {
      const col = { GEN_CREATED: '#d97706', GEN_RUNNING: VCS.color('p'), GEN_SUSPENDED: '#2563eb', GEN_CLOSED: '#dc2626' }[f.state];
      const lines = (arr, cur) => `<pre style="margin:0"><code>${arr.map((l, k) => `<span style="display:block;${k === cur ? 'background:var(--tp-soft);outline:1px solid var(--tp)' : ''}">${VCS.esc(l)}</span>`).join('')}</code></pre>`;
      let html = `<div class="grid g-2"><div><div class="sim-cap">Generator function</div>${lines(code, f.gl)}<div class="sim-cap mt-1">Caller</div>${lines(caller, f.cl)}</div><div>
        <div class="sim-cap">Generator object</div><div class="row"><span class="chip" style="background:${col};color:#fff;border-color:${col}">${f.state}</span><span class="chip">frame locals: n = ${f.n}</span><span class="chip">paused at: ${f.state === 'GEN_SUSPENDED' ? 'after “yield n”' : f.state === 'GEN_CREATED' ? 'start of body' : f.state === 'GEN_CLOSED' ? '— (finished)' : 'running'}</span></div>
        <div class="stat mt-1"><div class="k">Caller received</div><div class="v">${f.recv}</div></div>
        <div class="sim-cap mt-1">Console output</div><div class="calc">${f.out.join('\n') || '—'}</div></div></div>`;
      if (f.mem) {
        const listMB = 1e6 * 8 / 1e6 + 1e6 * 28 / 1e6;
        html += `<div class="card mt-2"><div class="sim-cap">Approximate memory for 1,000,000 squares (64-bit CPython)</div>
          <div class="mbar"><span>List</span><span class="track"><i style="width:100%;background:#dc2626"></i></span><span class="sc">${listMB.toFixed(0)} MB</span></div>
          <div class="mbar best"><span>Generator</span><span class="track"><i style="width:1%"></i></span><span class="sc">~0.0002 MB</span></div>
          <p class="faint mb-0" style="font-size:.85rem">List: 8 MB of pointers + ~28 MB of int objects. Generator: one frame (~200 bytes) and the current value.</p></div>`;
      }
      box.innerHTML = html;
    }
    return { frames, render };
  });
})();
