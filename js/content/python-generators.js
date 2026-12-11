/* VisualCS content — Python iterators & generators (sections A–M). Simulation: js/viz/python-generators.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  VCS.defineTopic('python-generators', {
    tagline: 'A generator function <b>pauses</b> at each <code>yield</code>, keeping its local variables, and <b>resumes</b> on the next <code>next()</code>. Values are produced <b>lazily</b>, one at a time — so pipelines over huge data use almost no memory.',
    A: {
      what: 'An <b>iterator</b> is an object with <code>__next__</code> that returns successive values and raises <code>StopIteration</code> when done. A <b>generator</b> is an iterator created by a function containing <code>yield</code> (or a generator expression); its execution frame is suspended between values.',
      why: 'Building whole lists in memory before processing (e.g. reading a 10 GB log) is slow and can exhaust RAM. PEP 255 (Python 2.2, 2001) added generators so sequences can be produced lazily with ordinary-looking code.',
      problem: 'Process large or infinite streams item by item, compose processing pipelines, and write iterators without boilerplate classes.',
      where: 'Reading files line by line, range(), dict.items(), database cursors, streaming APIs, data-loading pipelines in ML (PyTorch datasets), asyncio (built on generator-like coroutines), itertools.',
      happens: 'Calling a generator function returns a generator object without running the body. Each next() runs the body until the next yield, hands out the value and freezes the frame; the following next() resumes right after that yield. Returning ends it with StopIteration, which for loops catch.',
      model: '<b>A bookmark in a recipe.</b> The cook (generator) does steps until a dish is ready (yield), hands it over and puts a bookmark in the recipe. Next time, they continue from the bookmark with all ingredients still on the counter.',
      outcomes: ['Explain the iterator protocol (iter, next, StopIteration).', 'Trace a generator’s state: created, running, suspended, closed.', 'Predict output when print and yield are interleaved.', 'Compare memory use of lists and generators.', 'Build lazy pipelines with generator expressions and itertools.']
    },
    B: {
      title: 'A cook with a bookmark',
      story: 'Guests ask for dishes one at a time. The cook doesn’t prepare all courses in advance; for each request they continue the recipe from the bookmark, finish the next dish, hand it over and pause. The counter keeps all their prepared ingredients (local variables). When the recipe ends, the cook says “that’s all” (StopIteration).',
      life: [['📖', 'Recipe', 'Generator function body.'], ['🔖', 'Bookmark', 'Saved instruction pointer.'], ['🧂', 'Ingredients left on the counter', 'Saved local variables.'], ['🍽️', 'Handing over a dish', 'yield value.'], ['🙋', 'Guest asking for the next dish', 'next(gen).']],
      tech: [['🔁', 'Iterable', 'Has __iter__ returning an iterator.'], ['➡️', 'Iterator', 'Has __next__.'], ['⏸️', 'yield', 'Suspend and produce a value.'], ['🧊', 'Frame', 'Locals + instruction pointer kept alive.'], ['🛑', 'StopIteration', 'Signals exhaustion.']],
      map: [['Cook pauses', 'Generator frame suspended', 'Nothing runs between next() calls — no background thread.'], ['Dish handed over', 'yield', 'yield can also receive values (send) and delegate (yield from).'], ['Recipe finished', 'StopIteration', 'A generator cannot be restarted; create a new one.']],
      reality: 'Generators are single-pass: iterating twice gives nothing the second time. They keep their frame (and anything it references) alive until exhausted or garbage-collected.'
    },
    C: {
      intro: 'Iterator protocol and generator states.',
      math: `<pre><code>it = iter(iterable)        # calls iterable.__iter__()
while True:
    try:
        x = next(it)       # calls it.__next__()
    except StopIteration:
        break
    body(x)               # ← this is exactly what "for x in iterable" does</code></pre>`,
      diagram: {
        w: 1100, h: 230, title: 'Generator lifecycle', desc: 'Calling the generator function creates a generator object in the created state. next starts running until a yield, which returns a value and suspends. Further next calls resume after the yield. Returning or falling off the end raises StopIteration and the generator is closed.',
        nodes: [['call', 20, 80, 170, 70, 'gen = f()', 'body NOT run yet', 'slate'], ['created', 220, 80, 160, 70, 'GEN_CREATED', '', 'amber'], ['running', 420, 80, 160, 70, 'GEN_RUNNING', 'executes until yield', 'p'], ['susp', 640, 20, 180, 70, 'GEN_SUSPENDED', 'locals + position saved', 'blue'], ['closed', 640, 140, 180, 70, 'GEN_CLOSED', 'return → StopIteration', 'red'], ['caller', 870, 80, 210, 70, 'Caller / for loop', 'receives value', 'green']],
        edges: [['call', 'created', ''], ['created', 'running', 'next()'], ['running', 'susp', 'yield v'], ['susp', 'running', 'next()', { curve: -40 }], ['running', 'closed', 'return'], ['susp', 'caller', 'v'], ['closed', 'caller', 'StopIteration']]
      },
      legend: [['amber', 'Created'], ['p', 'Running'], ['blue', 'Suspended'], ['red', 'Closed']]
    },
    D: {
      intro: 'Step through <code>countdown(3)</code>: watch the generator’s state, its saved local variable n, the current line, and what the caller receives — including when “start” and “done” are printed.',
      whatif: 'The last steps compare <code>sum([x*x for x in range(10**6)])</code> with <code>sum(x*x for x in range(10**6))</code>: the list materialises a million items; the generator holds one at a time.',
      reality: 'Memory sizes are approximate (64-bit CPython): a list of 1,000,000 ints needs ~8 MB of pointers plus ~28 MB of int objects; a generator object is ~200 bytes regardless of length.'
    },
    E: [
      ['Call the generator function', 'Calling countdown(3) creates a generator object; no body code runs.', 'Laziness: work happens only on demand.', 'Python runtime', 'Arguments', 'Generator object (CREATED)', 'Call next().'],
      ['First next(): run to yield', 'The body runs from the top until the first yield, which returns its value.', 'Produce the first item.', 'Generator frame', 'next() call', 'First value; frame SUSPENDED', 'Wait.'],
      ['Suspend and keep state', 'The frame (locals, position) is frozen; the caller continues.', 'Resume later exactly where it stopped.', 'Generator object', 'Frame', 'Saved state', 'Next call.'],
      ['Resume after yield', 'next() continues after the last yield with local variables intact.', 'Produce the next item incrementally.', 'Generator frame', 'Saved state', 'Next value', 'Repeat or finish.'],
      ['Exhaustion: StopIteration', 'When the body returns, next() raises StopIteration; for loops catch it and stop.', 'Signals the end of the sequence.', 'Iterator protocol', 'Function return', 'StopIteration; CLOSED', 'Done.'],
      ['Lazy pipelines & memory', 'Chain generators/expressions so each item flows through all stages before the next is produced.', 'Constant memory for any stream length.', 'Generator expressions, itertools', 'Stream', 'Results with O(1) memory', 'Use in real data processing.']
    ],
    F: [
      { term: 'Iterable', def: 'An object that can return an iterator via __iter__ (lists, strings, dicts, files, ranges).', purpose: 'Usable in for loops and comprehensions.', how: 'iter(obj) calls obj.__iter__().', example: 'for ch in "hey": …', related: 'Iterator', deep: '<p>Containers are iterable but not iterators: each iter(list) gives a fresh iterator, so you can loop a list many times.</p>' },
      { term: 'Iterator', def: 'An object with __next__ returning successive values and raising StopIteration at the end (and __iter__ returning itself).', purpose: 'One-pass traversal with state.', how: 'next(it).', example: 'it = iter([1, 2]); next(it) → 1.', related: 'Iterable', deep: '<p>Iterators are exhausted after one pass; zip, map, filter, enumerate all return lazy iterators in Python 3.</p>' },
      { term: 'Generator function & yield', alias: ['yield', 'generator'], def: 'A function containing yield; calling it returns a generator object.', purpose: 'Write iterators as simple functions.', how: 'yield suspends and produces a value; return ends iteration.', example: 'def evens(): n = 0; while True: yield n; n += 2', related: 'Coroutine', deep: '<p>Generators also support send(value), throw(exc) and close(); yield from delegates to a sub-generator.</p>' },
      { term: 'Generator expression', alias: ['genexpr'], def: 'Lazy, parenthesised comprehension: (expr for x in it if cond).', purpose: 'Concise lazy pipelines.', how: 'Produces items on demand.', example: 'sum(x*x for x in range(10**6))', related: 'List comprehension', deep: '<p>[x for …] builds a list immediately; (x for …) builds a generator — one character, very different memory behaviour.</p>' },
      { term: 'StopIteration', def: 'Exception signalling that an iterator has no more values.', purpose: 'End iteration cleanly.', how: 'Raised by __next__; caught by for loops.', example: 'next(iter([])) raises StopIteration.', related: 'Iterator protocol', deep: '<p>Since PEP 479 (Python 3.7), a StopIteration raised inside a generator body is converted to RuntimeError, to avoid silently truncating loops.</p>' },
      { term: 'Lazy evaluation', alias: ['lazy'], def: 'Computing values only when needed.', purpose: 'Save memory and time; handle infinite streams.', how: 'Generators produce one value per next().', example: 'itertools.count() is infinite but safe to take(5) from.', related: 'Spark laziness', deep: '<p>Same idea as Spark transformations or SQL cursors: build a plan, pull results on demand.</p>' },
      { term: 'itertools', def: 'Standard library of fast iterator building blocks.', purpose: 'Compose lazy pipelines.', how: 'islice, chain, groupby, count, cycle, accumulate, product…', example: 'list(islice(count(10), 3)) → [10, 11, 12].', related: 'Functional programming', deep: '<p>itertools functions are implemented in C and return iterators, so they are both fast and memory-efficient.</p>' }
    ],
    G: {
      intro: 'Trace the program and predict the exact output.',
      steps: [
        ['Code', '<pre><code>def countdown(n):\n    print("start")\n    while n &gt; 0:\n        yield n\n        n -= 1\n    print("done")\n\ngen = countdown(3)\nprint("created")\nprint(next(gen))\nprint(next(gen))\nfor v in gen:\n    print("loop", v)</code></pre>'],
        ['Creation', '<div class="calc">gen = countdown(3) → generator object, nothing printed\nprint("created") → created</div>'],
        ['First next()', '<div class="calc">body starts: prints start; n = 3 > 0 → yield 3 (suspend)\nprint → 3</div>'],
        ['Second next()', '<div class="calc">resume after yield: n -= 1 → 2; loop → yield 2\nprint → 2</div>'],
        ['for loop finishes it', '<div class="calc">next → n = 1 → yield 1 → prints "loop 1"\nnext → n = 0, loop ends, prints "done", returns → StopIteration → for loop exits</div>']
      ],
      result: '<pre>created\nstart\n3\n2\nloop 1\ndone</pre>',
      interpret: '“start” appears only when the first value is requested, proving laziness. The for loop continued from where the manual next() calls left off — the generator is a single shared, one-pass iterator.',
      tryit: ['How much memory (roughly) do sum([x for x in range(10**7)]) and sum(x for x in range(10**7)) need?', '<div class="calc">list: 10⁷ pointers × 8 B ≈ 80 MB + int objects (~28 B each, ≈ 280 MB) → hundreds of MB\ngenerator: ≈ 200 B (one value alive at a time)</div>']
    },
    H: {
      tables: [{ title: 'List vs generator', head: ['Aspect', 'List / list comprehension', 'Generator / generator expression'], rows: [['Evaluation', 'Eager (all at once)', 'Lazy (on demand)'], ['Memory', 'O(n)', 'O(1)'], ['Passes', 'Many', 'One (single-use)'], ['Indexing / len()', 'Yes', 'No'], ['Infinite sequences', 'Impossible', 'Possible'], ['Best for', 'Small data reused often', 'Streams, pipelines, huge/infinite data']] }, { title: 'Iterator class vs generator function', head: ['Aspect', 'Class with __iter__/__next__', 'Generator function'], rows: [['Boilerplate', 'More (state in attributes)', 'Minimal (state in locals)'], ['StopIteration', 'Raise manually', 'Automatic on return'], ['Extra methods', 'Any you define', 'send, throw, close']] }],
      choose: { options: ['List', 'Generator'], questions: [['Do you need to iterate several times or index into the data?', [3, 0], [0, 2], 'Generators are single-pass.'], ['Is the data larger than memory or a stream?', [0, 3], [2, 0], 'Laziness keeps memory constant.'], ['Do you only need the first few results?', [0, 3], [1, 1], 'Generators stop computing early.']] }
    },
    I: {
      adv: [['Memory-efficient', 'O(1) memory regardless of size.'], ['Lazy', 'Work only for values actually used.'], ['Composable', 'Clean pipelines.'], ['Infinite streams', 'count(), cycle().'], ['Simple code', 'State kept in local variables.']],
      dis: [['Single-use', 'Exhausted after one pass.'], ['No random access', 'No indexing or len().'], ['Debugging', 'Lazy evaluation hides when code runs.'], ['Exceptions surface late', 'Errors appear when consumed.']],
      lim: [['Repeated passes over small data', 'A list is simpler.'], ['Need for sorting or len()', 'Materialise first.'], ['CPU parallelism', 'Generators are not threads.']],
      apps: [['File processing', 'for line in open(f): …'], ['Data pipelines', 'ETL over large CSVs.'], ['ML data loaders', 'Batches streamed to training.'], ['Web streaming', 'Streaming HTTP responses (Flask/Django).'], ['asyncio', 'Coroutines evolved from generators.']]
    },
    J: {
      defs: [['Iterator', `An object implementing ${kw('__next__')} that returns successive values and raises ${kw('StopIteration')}.`], ['Generator', `An iterator produced by a function containing ${kw('yield')}, which ${kw('suspends')} and ${kw('resumes')} its frame.`], ['Lazy evaluation', `Producing values ${kw('only when requested')}.`]],
      two: [['Difference between iterable and iterator?', '<p>An iterable can <mark class="kw">produce an iterator</mark> (__iter__); an iterator <mark class="kw">yields values</mark> via __next__ and is single-pass.</p>'], ['What does yield do?', '<p>Returns a value to the caller and <mark class="kw">suspends</mark> the function, preserving its <mark class="kw">local state</mark>.</p>'], ['Why are generators memory-efficient?', '<p>They produce <mark class="kw">one item at a time</mark> instead of storing all items.</p>']],
      five: [['Explain the iterator protocol with code.', '<p>iter(), next(), StopIteration, equivalent while-loop for a for-loop (Section C), custom iterator class example.</p>'], ['Trace a generator function’s execution.', '<p>Use the countdown example: states CREATED → RUNNING → SUSPENDED → … → CLOSED with the printed output order (Section G).</p>']],
      ten: [['Explain iterators and generators in Python, including the iterator protocol, yield, generator states, generator expressions and memory benefits, with examples.', '<p>Introduction → iterables vs iterators → protocol → generator functions and yield → state diagram → traced example → generator expressions vs list comprehensions → memory calculation → pipelines/itertools → limitations → conclusion.</p>']],
      compare: [['Compare list comprehensions and generator expressions.', '<p>Use the List vs generator table.</p>']],
      numerical: [['A generator yields 1, 2, 3. What does list(gen) return the first time and the second time?', '<div class="calc">first: <span class="hl">[1, 2, 3]</span>\nsecond: <span class="hl">[]</span> (exhausted)</div>']],
      marks: '<ul class="mb-0"><li>Protocol definitions: 2.</li><li>yield and states: 3.</li><li>Traced example: 3.</li><li>Memory/pipelines: 2.</li></ul>',
      keywords: ['iterable', 'iterator', '__iter__', '__next__', 'StopIteration', 'generator', 'yield', 'suspend / resume', 'lazy evaluation', 'generator expression', 'single-pass', 'itertools']
    },
    K: [
      { t: 'mcq', q: 'What does calling a generator function (e.g. g = countdown(3)) do?', o: ['Runs the whole body', 'Runs until the first yield', 'Returns a generator object without running the body', 'Raises StopIteration'], a: 2, why: 'Execution starts only on the first next().', no: ['No.', 'That is the first next().', null, 'No.'] },
      { t: 'tf', q: 'True or false: you can loop over the same generator object twice and get all values both times.', a: false, why: 'False. Generators are single-pass; the second loop yields nothing.' },
      { t: 'fill', q: 'An iterator signals it has no more values by raising ____.', a: ['stopiteration'], why: 'for loops catch StopIteration.' },
      { t: 'num', q: 'g = (x*x for x in range(5)). After next(g) twice, what does the third next(g) return?', a: 4, tol: 0, why: '0, 1, then 2² = 4.' },
      { t: 'order', q: 'Order the generator states for countdown(1) fully consumed.', o: ['CREATED (object made, body not run)', 'RUNNING (until yield 1)', 'SUSPENDED (value 1 handed out)', 'RUNNING (resumes, loop ends)', 'CLOSED (StopIteration)'], why: 'Lifecycle of a generator.' },
      { t: 'scn', q: 'Processing a 20 GB log with lines = f.readlines() crashes with MemoryError. Fix?', o: ['Buy more RAM', 'Iterate lazily: for line in f (the file object is an iterator)', 'Use a tuple', 'Sort the file'], a: 1, why: 'Lines are read one at a time.', no: ['Not scalable.', null, 'Still loads everything.', 'Irrelevant.'] },
      { t: 'match', q: 'Match the expression to its type.', o: [['[x for x in r]', 'List (eager)'], ['(x for x in r)', 'Generator (lazy)'], ['{x for x in r}', 'Set'], ['{x: 1 for x in r}', 'Dict']], why: 'Comprehension syntax.' },
      { t: 'mcq', q: 'Which is infinite but still safe to use with islice?', o: ['list(range(10**100))', 'itertools.count()', '[1] * 10**12', 'open(file).read()'], a: 1, why: 'count() is a lazy infinite iterator.', no: ['Materialises.', null, 'Allocates a huge list.', 'Reads all at once.'] },
      { t: 'tf', q: 'True or false: a for loop calls iter() on its iterable and next() until StopIteration.', a: true, why: 'That is the iterator protocol.' },
      { t: 'mcq', q: 'In countdown(3), when is "start" printed?', o: ['When countdown(3) is called', 'On the first next()', 'After the last value', 'Never'], a: 1, why: 'The body runs only when the first value is requested.', no: ['Body not yet run.', null, 'No.', 'It is printed.'] }
    ],
    L: { scenario: 'A friend’s data script reads a 5 GB CSV into a list and runs out of memory. Explain how generators fix it.', model: '<p>“Right now you load every row into a <b>list</b> first — 5 GB of data sitting in memory. A <b>generator</b> produces one row at a time: a function with <b>yield</b> hands out a row, then <b>pauses</b>, remembering where it was, until you ask for the next one. Python’s file objects already work like this, so <code>for line in f</code> reads lazily. You can chain steps — read, clean, filter, convert — as generator expressions, and each row flows through all of them before the next is read, so memory stays tiny no matter how big the file is. Just remember a generator can only be looped once.”</p>', checklist: ['List loads everything (eager)', 'Generator yields one item at a time', 'Pause/resume with saved state', 'Lazy pipelines', 'Constant memory', 'Single-pass limitation'] },
    M: {
      myths: [['Calling a generator function runs it.', 'It returns a generator object; next() starts it.', ''], ['Generators run in the background.', 'Nothing runs between next() calls.', ''], ['Generators can be reused.', 'They are single-pass.', ''], ['(x for x in r) is a tuple comprehension.', 'It is a generator expression; use tuple(...) for a tuple.', ''], ['Generators are always faster.', 'They save memory; per-item speed is similar or slightly slower.', '']],
      sheet: { def: 'Iterators produce values via __next__ until StopIteration; generators are iterators written with yield, suspending and resuming their frame lazily.', flow: 'gen = f() [CREATED] → next() [RUNNING → yield v → SUSPENDED] → next() resumes after yield … → return → StopIteration [CLOSED]', points: ['for loop = iter() + next() + catch StopIteration.', 'yield suspends with locals preserved.', 'Generator expressions are lazy: (… for …).', 'O(1) memory; single-pass; no len/index.', 'itertools for lazy pipelines.'], keywords: ['iterator', 'yield', 'StopIteration', 'lazy evaluation', 'generator expression'] }
    }
  });
})();
