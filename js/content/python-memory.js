/* VisualCS content — Python names, objects & memory (sections A–M). Simulation: js/viz/python-memory.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  VCS.defineTopic('python-memory', {
    tagline: 'In Python, variables are <b>names</b> attached to <b>objects</b>, not boxes holding values. Assignment binds a name; it never copies. <b>Mutable</b> objects can change in place, so aliases see the change. Objects die when their <b>reference count</b> reaches zero.',
    A: {
      what: 'Python’s data model: every value is an object with an identity (id), a type and a value; variables are names in a namespace that refer to objects. Memory is managed automatically by reference counting plus a cyclic garbage collector (in CPython).',
      why: 'Python aims for simplicity: no manual memory management, dynamic typing and a uniform object model. But treating names as references surprises learners coming from languages where variables are boxes — causing aliasing bugs.',
      problem: 'Understand exactly what =, function arguments, mutation, == vs is, copying and deletion do, so you can predict program behaviour and avoid bugs.',
      where: 'Every Python program — data science with pandas/NumPy (views vs copies), web back-ends (mutable default arguments), and interview questions on aliasing and copying.',
      happens: '<code>a = [1, 2]</code> creates a list object and binds name a to it (refcount 1). <code>b = a</code> binds b to the same object (refcount 2). <code>b.append(3)</code> mutates that one object, visible through a. Rebinding or deleting names decrements counts; at 0 the object is freed.',
      model: '<b>Name tags on balloons.</b> Objects are balloons; names are tags tied to them with strings. Several tags can be tied to one balloon. Cutting the last string lets the balloon float away (freed).',
      outcomes: ['Draw name → object diagrams for assignments.', 'Predict effects of mutation through aliases.', 'Distinguish == (equal value) from is (same object).', 'Explain mutability, immutability and rebinding (including +=).', 'Explain reference counting, garbage collection, and shallow vs deep copy.']
    },
    B: {
      title: 'Name tags on balloons',
      story: 'At a party, each balloon (object) can have several name tags tied to it. “a” and “b” can both be tied to the same red balloon; if you draw on the balloon using tag b, people looking via tag a see the drawing. Numbers and strings are like balloons that cannot be drawn on — “changing” them means tying the tag to a different balloon. When no tag holds a balloon, it drifts away and is cleaned up.',
      life: [['🎈', 'Balloon', 'Object in memory.'], ['🏷️', 'Name tag', 'Variable name.'], ['🧵', 'String', 'Reference (binding).'], ['🖍️', 'Drawing on a balloon', 'Mutation (append, item assignment).'], ['💨', 'Balloon floating away', 'Object freed (refcount 0).']],
      tech: [['🆔', 'id(obj)', 'Identity (in CPython, memory address).'], ['📦', 'type(obj)', 'Determines behaviour.'], ['🔗', 'Reference', 'Name → object binding.'], ['🔢', 'Reference count', 'Number of references to an object.'], ['♻️', 'GC', 'Collects reference cycles.']],
      map: [['Tag tied to balloon', 'Name bound to object', 'Names live in namespaces (dicts) of frames, modules, objects.'], ['Can’t draw on some balloons', 'Immutable types (int, str, tuple)', 'A tuple is immutable but may contain mutable objects.'], ['Balloon floats away instantly', 'Reference counting frees at zero', 'Cycles (a refers to b refers to a) need the cyclic GC.']],
      reality: 'Small integers (−5…256) and some strings are cached/interned by CPython, so <code>is</code> may unexpectedly be True for them — never use <code>is</code> to compare values; use it only for identity checks like <code>x is None</code>.'
    },
    C: {
      intro: 'Namespaces, references and the heap.',
      diagram: {
        w: 1100, h: 300, title: 'Python names and objects', desc: 'The global frame namespace holds names a, b and c. Names a and b both reference one list object with refcount 2; c references a different list object with equal value. Name x references int object 5.',
        groups: [[20, 20, 260, 260, 'Frame (namespace)', 'blue'], [360, 20, 720, 260, 'Heap (objects)', 'p']],
        nodes: [['a', 40, 60, 100, 44, 'a', '', 'blue'], ['b', 40, 120, 100, 44, 'b', '', 'blue'], ['c', 40, 180, 100, 44, 'c', '', 'blue'], ['x', 160, 60, 100, 44, 'x', '', 'blue'], ['l1', 400, 70, 280, 70, 'list  id 0x…a0', '[1, 2, 3] · refcount 2', 'p', { d: 'One mutable list object referenced by a and b.' }], ['l2', 400, 180, 280, 70, 'list  id 0x…f8', '[1, 2, 3] · refcount 1', 'p', { d: 'Equal value, different object: a == c is True, a is c is False.' }], ['i5', 760, 70, 280, 70, 'int  id 0x…c0', '5 · immutable', 'amber']],
        edges: [['a', 'l1', ''], ['b', 'l1', ''], ['c', 'l2', ''], ['x', 'i5', '', { via: [[210, 30], [900, 30]] }]]
      },
      legend: [['blue', 'Names'], ['p', 'Mutable objects'], ['amber', 'Immutable objects']]
    },
    D: {
      intro: 'Execute a short script line by line. Names appear on the left, objects on the right with id, value and reference count. Arrows are references.',
      whatif: 'Watch line 5: a == c is True but a is c is False. Line 7: y = y + 1 rebinds y to a new int — x is untouched. Line 9: the function mutates the caller’s list through its parameter.',
      reality: 'Ids shown are illustrative; CPython’s id() is the object’s memory address. Integers in −5…256 are pre-allocated singletons.'
    },
    E: [
      ['Create and bind', 'An expression creates (or finds) an object; = binds a name to it.', 'Names are references, not containers.', 'Interpreter + namespace', 'Expression', 'Object + binding', 'More bindings.'],
      ['Aliasing', 'b = a binds another name to the same object; refcount rises.', 'No copying happens on assignment.', 'Namespace', 'Existing object', 'Two names, one object', 'Mutate?'],
      ['Mutation vs rebinding', 'Mutating (append) changes the shared object; rebinding (y = y + 1) points a name at a new object.', 'Mutable vs immutable types behave differently.', 'Object methods / assignment', 'Object', 'Changed object or new binding', 'Compare objects.'],
      ['Equality vs identity', '== compares values (__eq__); is compares identities (same object).', 'Two distinct objects can be equal.', 'Operators', 'Two references', 'True/False', 'Call functions.'],
      ['Function arguments', 'Calling f(a) binds the parameter to the same object (call by object reference / sharing).', 'Functions can mutate caller’s mutable objects, but rebinding inside does not affect the caller.', 'Call frame', 'Argument objects', 'Parameter bindings', 'Release references.'],
      ['Reference counting & GC', 'del/rebinding decrements counts; at 0 the object is freed; cyclic GC handles cycles.', 'Automatic memory management.', 'CPython memory manager', 'Refcount changes', 'Freed memory', 'Done.']
    ],
    F: [
      { term: 'Name & binding', alias: ['variable', 'binding', 'name'], def: 'A name is a label in a namespace that refers to an object; assignment binds it.', purpose: 'Access objects.', how: '= binds; del unbinds; scope via LEGB (Local, Enclosing, Global, Built-in).', example: 'a = [1, 2] binds a to a new list.', related: 'Namespace', deep: '<p>Namespaces are implemented largely as dictionaries (globals(), obj.__dict__); function locals are optimised into arrays.</p>' },
      { term: 'Object identity (id, is)', alias: ['id', 'is', 'identity'], def: 'Every object has a unique identity for its lifetime; is tests whether two references are the same object.', purpose: 'Distinguish “same object” from “equal value”.', how: 'a is b ⇔ id(a) == id(b).', example: '[1] == [1] True; [1] is [1] False.', related: 'Equality', deep: '<p>Use is for singletons: None, True, False, sentinel objects. Ids can be reused after an object is freed.</p>' },
      { term: 'Mutable vs immutable', alias: ['mutable', 'immutable'], def: 'Mutable objects can change in place (list, dict, set); immutable cannot (int, float, str, tuple, frozenset).', purpose: 'Predict aliasing effects and hashability.', how: 'Operations on immutables create new objects.', example: 's = "hi"; s += "!" creates a new str.', related: 'Hashing', deep: '<p>Only hashable (normally immutable) objects can be dict keys or set members. For lists, a += [x] mutates in place (__iadd__) while a = a + [x] creates a new list — aliases behave differently!</p>' },
      { term: 'Aliasing', alias: ['alias'], def: 'Multiple names referring to the same object.', purpose: 'Source of shared-state bugs and of efficiency.', how: 'b = a, passing arguments, storing in containers.', example: 'grid = [[0]*3]*3 creates 3 references to the same row.', related: 'Copying', deep: '<p>[[0]*3]*3 → changing grid[0][0] changes every row; use [[0]*3 for _ in range(3)].</p>' },
      { term: 'Reference counting', alias: ['refcount', 'sys.getrefcount'], def: 'CPython tracks how many references point to each object and frees it when the count reaches 0.', purpose: 'Immediate, deterministic memory reclamation.', how: 'Increment on new reference, decrement on deletion/rebinding.', example: 'sys.getrefcount(obj) (shows one extra for its own argument).', related: 'Garbage collection', deep: '<p>The Global Interpreter Lock historically protected these counts; free-threaded CPython (3.13+) uses biased/atomic reference counting.</p>' },
      { term: 'Garbage collection (cycles)', alias: ['garbage collection', 'gc'], def: 'A cyclic GC finds groups of objects that reference each other but are unreachable.', purpose: 'Free cycles reference counting cannot.', how: 'Generational collector (gen 0, 1, 2) traversing container objects.', example: 'a = []; a.append(a); del a → collected by gc.', related: 'Reference counting', deep: '<p>gc.collect() forces a collection; weakref creates references that do not increase counts.</p>' },
      { term: 'Shallow vs deep copy', alias: ['copy', 'deepcopy'], def: 'Shallow copy creates a new outer container sharing inner objects; deep copy recursively copies everything.', purpose: 'Avoid unintended sharing.', how: 'list(a), a[:], copy.copy(a); copy.deepcopy(a).', example: 'Copying [[1], [2]] shallowly still shares the inner lists.', related: 'Aliasing', deep: '<p>deepcopy keeps a memo dict to handle cycles and shared references correctly.</p>' },
      { term: 'Mutable default argument', alias: ['default argument'], def: 'Default values are evaluated once at function definition; a mutable default is shared across calls.', purpose: 'Classic bug to recognise.', how: 'def add(x, items=[]): items.append(x) keeps growing.', example: 'Use items=None, then items = [] inside.', related: 'Function objects', deep: '<p>The default object is stored in f.__defaults__.</p>' }
    ],
    G: {
      intro: 'Predict the output, then check with the reference diagram.',
      steps: [
        ['Code', '<pre><code>a = [1, 2]\nb = a\nb.append(3)\nc = [1, 2, 3]\nprint(a, a == c, a is c)\nx = 5\ny = x\ny = y + 1\nprint(x, y)\ndef add(lst):\n    lst.append(4)\n    lst = [99]\nadd(a)\nprint(a, b)</code></pre>'],
        ['Lines 1–3', '<div class="calc">a → list#1 [1, 2]               refcount(list#1) = 1\nb = a → b → list#1               refcount = 2\nb.append(3) → list#1 = [1, 2, 3] (a sees it too)</div>'],
        ['Line 4–5', '<div class="calc">c → list#2 [1, 2, 3]  (new object)\nprint → <span class="hl">[1, 2, 3] True False</span></div>'],
        ['Lines 6–9', '<div class="calc">x → int 5; y = x → y → same int 5\ny = y + 1 → new int 6; y rebinds, x unchanged\nprint → <span class="hl">5 6</span></div>'],
        ['Lines 10–14', '<div class="calc">add(a): lst → list#1 (refcount 3 during the call)\nlst.append(4) → list#1 = [1, 2, 3, 4]\nlst = [99] → only the local name rebinds; caller unaffected\nprint → <span class="hl">[1, 2, 3, 4] [1, 2, 3, 4]</span></div>']
      ],
      result: '<p>Output: <code>[1, 2, 3] True False</code>, <code>5 6</code>, <code>[1, 2, 3, 4] [1, 2, 3, 4]</code>.</p>',
      interpret: 'Mutation is visible through every alias; rebinding only moves one name. Function parameters are just more names bound to the caller’s objects.',
      tryit: ['What does this print?<br><code>grid = [[0] * 2] * 2; grid[0][0] = 7; print(grid)</code>', '<div class="calc"><span class="hl">[[7, 0], [7, 0]]</span> — both rows are the same list object.</div><p>Fix: <code>grid = [[0] * 2 for _ in range(2)]</code>.</p>']
    },
    H: {
      tables: [{ title: 'Python “names” vs C/Java “boxes”', head: ['Aspect', 'Python', 'C (primitives) / Java primitives'], rows: [['Variable holds', 'Reference to an object', 'The value itself'], ['b = a', 'Same object, no copy', 'Copies the value'], ['Types', 'Belong to objects (dynamic)', 'Belong to variables (static)'], ['Memory', 'Automatic: refcount + GC', 'Manual (C) / GC (Java objects)']] }, { title: '== vs is; copy vs deepcopy', head: ['Operation', 'Checks / does', 'Example'], rows: [['a == b', 'Equal values (__eq__)', '[1, 2] == [1, 2] → True'], ['a is b', 'Same object', '[1, 2] is [1, 2] → False'], ['copy.copy', 'New outer object, shared inner', 'Nested lists still shared'], ['copy.deepcopy', 'Fully independent copy', 'Slower, recursive']] }],
      choose: { options: ['Alias (b = a)', 'Shallow copy', 'Deep copy'], questions: [['Do you want changes through b to affect a?', [3, 0, 0], [0, 2, 2], 'Aliasing shares one object.'], ['Does the structure contain nested mutable objects you will modify?', [0, 0, 3], [1, 2, 1], 'Only deepcopy separates inner objects.'], ['Is it a flat list of immutable values?', [0, 3, 1], [1, 0, 2], 'A shallow copy is enough and cheaper.']] }
    },
    I: {
      adv: [['No manual memory management', 'Fewer leaks and dangling pointers.'], ['Cheap assignment', 'Binding is O(1), no copying.'], ['Uniform model', 'Everything is an object.'], ['Deterministic freeing', 'Refcounting frees objects immediately.']],
      dis: [['Aliasing surprises', 'Shared mutable state bugs.'], ['Memory overhead', 'Each object carries type/refcount headers.'], ['GC pauses', 'Cyclic collection costs time.'], ['Performance', 'Indirection slower than raw values.']],
      lim: [['Huge numeric arrays as lists', 'Use NumPy (contiguous buffers).'], ['Real-time strict memory control', 'Lower-level languages.'], ['Relying on is for values', 'Undefined across implementations.']],
      apps: [['Data science', 'Understanding pandas/NumPy views vs copies.'], ['Web back-ends', 'Avoiding mutable defaults & shared state.'], ['Interviews', 'Aliasing and copying questions.'], ['Debugging', 'Memory leaks via lingering references.'], ['Caching', 'Weak references for caches.']]
    },
    J: {
      defs: [['Variable (Python)', `A ${kw('name')} bound to an ${kw('object')}; assignment ${kw('binds')} rather than copies.`], ['Mutable object', `An object whose ${kw('state can change in place')} (list, dict, set).`], ['Reference counting', `Tracking the ${kw('number of references')} to an object and ${kw('freeing it at zero')}.`]],
      two: [['Difference between == and is?', '<p>== compares <mark class="kw">values</mark>; is compares <mark class="kw">identity</mark> (same object).</p>'], ['Why does modifying b change a after b = a?', '<p>Both names <mark class="kw">reference the same mutable object</mark>; assignment does not copy.</p>'], ['What is a mutable default argument problem?', '<p>The default object is created <mark class="kw">once</mark> and <mark class="kw">shared across calls</mark>.</p>']],
      five: [['Explain mutable and immutable objects with diagrams.', '<p>Draw names → objects for list append (shared change) and int rebinding (new object); list examples of each category; hashability.</p>'], ['Explain Python memory management.', '<ul><li>Objects on a private heap.</li><li><mark class="kw">Reference counting</mark>.</li><li><mark class="kw">Cyclic garbage collector</mark> (generational).</li><li>Small-object allocator (pymalloc).</li><li>Small int caching/interning.</li></ul>']],
      ten: [['Explain Python’s object model and memory management, covering names, references, mutability, argument passing, equality vs identity, copying and garbage collection, with code and diagrams.', '<p>Introduction → names vs objects → aliasing diagram → mutability vs rebinding → argument passing (call by sharing) → == vs is → shallow/deep copy → refcounting + cyclic GC → common bugs → conclusion. Use Section G code and output.</p>']],
      compare: [['Compare shallow copy and deep copy.', '<p>Use the Section H table with a nested-list example.</p>']],
      numerical: [['After: a = []; b = a; c = [a, a]; del a — what is the reference count of the list (ignore temporary references)?', '<div class="calc">references: b (1) + two entries in c (2) = <span class="hl">3</span>  (del a removed one)</div>']],
      marks: '<ul class="mb-0"><li>Names vs objects: 2.</li><li>Mutability & aliasing with diagram: 3.</li><li>== vs is, copying: 2.</li><li>Memory management: 3.</li></ul>',
      keywords: ['name', 'object', 'reference', 'binding', 'identity', 'id()', 'mutable', 'immutable', 'aliasing', 'reference counting', 'garbage collection', 'shallow copy', 'deep copy']
    },
    K: [
      { t: 'mcq', q: 'After a = [1]; b = a; b.append(2), what is a?', o: ['[1]', '[1, 2]', '[2]', 'Error'], a: 1, why: 'a and b reference the same list.', no: ['No copy was made.', null, 'Append adds.', 'Valid.'] },
      { t: 'mcq', q: 'After x = 10; y = x; y += 1, what is x?', o: ['10', '11', 'None', 'Error'], a: 0, why: 'ints are immutable; y is rebound to a new int 11.', no: [null, 'x was not changed.', 'No.', 'Valid.'] },
      { t: 'tf', q: 'True or false: [1, 2] == [1, 2] is True but [1, 2] is [1, 2] is False.', a: true, why: 'Equal values, two distinct objects.' },
      { t: 'fill', q: 'CPython frees an object when its reference ____ drops to zero.', a: ['count'], why: 'Reference counting.' },
      { t: 'num', q: 'a = [0]; b = a; c = a; d = [a]. How many references point to the list object (ignoring temporaries)?', a: 4, tol: 0, why: 'a, b, c and the element inside d.' },
      { t: 'scn', q: 'def add(item, bucket=[]): bucket.append(item); return bucket. add(1) then add(2) returns [1, 2]. Fix?', o: ['Use a tuple', 'Use bucket=None and create a new list inside', 'Call gc.collect()', 'Rename bucket'], a: 1, why: 'The default list is created once at definition time.', no: ['Tuples can’t append.', null, 'Irrelevant.', 'Irrelevant.'] },
      { t: 'order', q: 'Order what happens in: b = a; del a; b = None (a referenced a list).', o: ['b also references the list (refcount 2)', 'del a removes one reference (refcount 1)', 'b = None removes the last reference (refcount 0)', 'The list object is freed'], why: 'Refcount drops step by step to zero.' },
      { t: 'match', q: 'Match the type to mutability.', o: [['list', 'Mutable'], ['tuple', 'Immutable'], ['dict', 'Mutable'], ['str', 'Immutable'], ['set', 'Mutable']], why: 'Core types.' },
      { t: 'mcq', q: 'Which copies nested lists independently?', o: ['b = a', 'b = a[:]', 'b = list(a)', 'b = copy.deepcopy(a)'], a: 3, why: 'Only deepcopy copies inner objects.', no: ['Alias.', 'Shallow.', 'Shallow.', null] },
      { t: 'tf', q: 'True or false: inside a function, rebinding a parameter (lst = [99]) changes the caller’s variable.', a: false, why: 'False. It rebinds only the local name.' }
    ],
    L: { scenario: 'A classmate’s code changed a list they never touched: they did `backup = scores`, then sorted `scores`, and `backup` changed too. Explain.', model: '<p>“In Python a variable isn’t a box holding a list — it’s a <b>name tag</b> tied to a list <b>object</b>. <code>backup = scores</code> didn’t copy anything; it tied a second tag to the <b>same</b> list (an <b>alias</b>). Sorting in place changed that single list, so both names show the change. Numbers and strings can’t change in place (<b>immutable</b>), so this only bites with <b>mutable</b> things like lists and dicts. Make a real copy: <code>backup = scores.copy()</code> (or <code>copy.deepcopy</code> for nested lists). You can check with <code>backup is scores</code> — True means same object.”</p>', checklist: ['Names reference objects', 'Assignment creates an alias, no copy', 'In-place mutation visible through aliases', 'Mutable vs immutable', 'Copy / deepcopy fix', 'is vs =='] },
    M: {
      myths: [['Variables store values.', 'Names reference objects.', ''], ['b = a copies a list.', 'It creates an alias.', ''], ['Python passes arguments by value.', 'It passes object references (call by sharing).', ''], ['is is a faster ==.', 'is checks identity; use == for values.', ''], ['Python never leaks memory.', 'Lingering references (caches, globals) keep objects alive.', '']],
      sheet: { def: 'Names are bound to objects; objects have identity, type, value; memory is freed by reference counting plus cyclic GC.', flow: 'expression → object (id, type, value) → name binding (refcount++) → alias / mutate / rebind → del or rebind (refcount--) → 0 → freed ; cycles → gc', points: ['Assignment never copies.', 'Mutation visible through aliases; rebinding is local.', '== value, is identity.', 'Shallow vs deep copy.', 'Mutable defaults are shared.'], keywords: ['reference', 'mutable', 'aliasing', 'reference counting', 'identity'] }
    }
  });
})();
