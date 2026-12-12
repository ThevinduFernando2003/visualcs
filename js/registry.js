/* =========================================================
   VisualCS — topic registry
   Single source of truth for navigation, search, dashboard,
   learning paths and the concept map. Adding a topic =
   adding one entry here + one HTML file in its folder.
   ========================================================= */
(function () {
  const VCS = (window.VCS = window.VCS || {});

  VCS.categories = [
    { id: 'data-engineering', name: 'Data Engineering & Big Data', short: 'Data Eng', color: '#ea580c', icon: '🛢️', blurb: 'Event streaming, distributed storage and distributed compute.' },
    { id: 'data-mining', name: 'Data Mining', short: 'Mining', color: '#047857', icon: '⛏️', blurb: 'Knowledge discovery, clustering, frequent patterns and forecasting.' },
    { id: 'machine-learning', name: 'Machine Learning', short: 'ML', color: '#2563eb', icon: '📈', blurb: 'Supervised learning: regression and classification models.' },
    { id: 'deep-learning', name: 'Deep Learning', short: 'DL', color: '#db2777', icon: '🧠', blurb: 'Neural networks, convolutions and attention.' },
    { id: 'ai-engineering', name: 'AI Engineering', short: 'AI Eng', color: '#7c3aed', icon: '🤖', blurb: 'Building LLM applications: embeddings, vector search and RAG.' },
    { id: 'sql', name: 'SQL & Databases', short: 'SQL', color: '#0369a1', icon: '🗄️', blurb: 'How relational databases join, index and find rows.' },
    { id: 'software-engineering', name: 'Software Engineering', short: 'SWE', color: '#0f766e', icon: '🛠️', blurb: 'Version control and how software teams deliver.' },
    { id: 'web-tech-stack', name: 'Web & Tech Stack', short: 'Web', color: '#0891b2', icon: '🌐', blurb: 'How a request travels the internet and how apps are packaged.' },
    { id: 'react', name: 'React', short: 'React', color: '#0e7490', icon: '⚛️', blurb: 'Rendering, reconciliation, state and hooks.' },
    { id: 'python', name: 'Python', short: 'Python', color: '#1d4ed8', icon: '🐍', blurb: 'What Python actually does with names, objects and iteration.' },
    { id: 'computer-systems', name: 'Computer Systems', short: 'Systems', color: '#9333ea', icon: '🖥️', blurb: 'Digital logic, processors, memory and operating systems — from gates to threads.' },
    { id: 'mathematics', name: 'Mathematics & Statistics', short: 'Maths', color: '#c2410c', icon: '∑', blurb: 'The maths behind engineering and data: statistics, transforms, linear algebra, optimisation.' },
    { id: 'algorithms-theory', name: 'Algorithms & Theory', short: 'Theory', color: '#4d7c0f', icon: '🧩', blurb: 'Graphs, automata, complexity and the algorithms that run underneath everything.' },
    { id: 'artificial-intelligence', name: 'Artificial Intelligence', short: 'AI', color: '#be123c', icon: '🦾', blurb: 'Search, planning, decision making under uncertainty and language.' },
    { id: 'humanities-management', name: 'Management & Professional', short: 'Mgmt', color: '#a16207', icon: '💼', blurb: 'Economics, management, people and professional practice for engineers.' }
  ];

  // id, title, category, icon, primary, secondary, summary, tags, prereq[], related[], minutes
  const T = (id, title, cat, icon, tp, ts, summary, tags, prereq, related, minutes) =>
    ({ id, title, cat, icon, tp, ts, summary, tags, prereq, related, minutes, path: 'topics/' + cat + '/' + id + '.html' });

  VCS.topics = [
    // ---- Data Engineering ----
    T('kafka', 'Apache Kafka', 'data-engineering', '📨', '#ea580c', '#f59e0b',
      'Distributed event streaming: producers, brokers, partitions, offsets and consumer groups.',
      ['streaming', 'event', 'broker', 'partition', 'offset', 'consumer group', 'message queue', 'pub/sub', 'replication'],
      [], ['spark', 'hadoop', 'data-warehousing'], 40),
    T('hadoop', 'Hadoop Ecosystem', 'data-engineering', '🐘', '#1e3a8a', '#ca8a04',
      'HDFS + YARN + MapReduce: how commodity clusters store and process big data.',
      ['big data', 'yarn', 'resource manager', 'node manager', 'hive', 'cluster', 'data locality'],
      [], ['hdfs', 'mapreduce', 'spark'], 35),
    T('hdfs', 'HDFS', 'data-engineering', '🗂️', '#1e40af', '#0891b2',
      'Hadoop Distributed File System: blocks, NameNode metadata, DataNodes and 3x replication.',
      ['namenode', 'datanode', 'block', 'replication', 'rack awareness', 'heartbeat', 'distributed storage'],
      ['hadoop'], ['mapreduce', 'hadoop'], 35),
    T('mapreduce', 'MapReduce', 'data-engineering', '🧮', '#4338ca', '#d97706',
      'Split → Map → Shuffle & Sort → Reduce, traced on a real word-count job.',
      ['map', 'reduce', 'shuffle', 'sort', 'combiner', 'partitioner', 'word count', 'key value'],
      ['hdfs'], ['spark', 'hadoop'], 35),
    T('spark', 'Apache Spark', 'data-engineering', '⚡', '#dc2626', '#f97316',
      'In-memory distributed compute: RDDs, lazy DAGs, narrow vs wide dependencies, stages and tasks.',
      ['rdd', 'dag', 'lazy evaluation', 'transformation', 'action', 'stage', 'executor', 'driver', 'in-memory'],
      ['mapreduce'], ['kafka', 'hadoop', 'data-warehousing'], 40),
    T('data-warehousing', 'Data Warehousing', 'data-engineering', '🏬', '#1d4ed8', '#0d9488',
      'ETL, star schemas, fact & dimension tables, OLAP cubes and OLTP vs OLAP.',
      ['etl', 'star schema', 'fact table', 'dimension', 'olap', 'oltp', 'cube', 'snowflake schema', 'data mart'],
      [], ['data-mining', 'sql-joins', 'spark'], 35),

    // ---- Data Mining ----
    T('data-mining', 'Data Mining & KDD', 'data-mining', '💎', '#047857', '#1e3a8a',
      'The Knowledge Discovery in Databases process: selection, preprocessing, transformation, mining, evaluation.',
      ['kdd', 'preprocessing', 'cleaning', 'normalization', 'patterns', 'crisp-dm'],
      ['data-warehousing'], ['clustering', 'apriori', 'classification'], 30),
    T('clustering', 'Clustering Overview', 'data-mining', '🫧', '#7c3aed', '#4f46e5',
      'Unsupervised grouping: distance measures, partitioning vs density vs hierarchical methods.',
      ['unsupervised', 'distance', 'euclidean', 'manhattan', 'silhouette', 'cluster'],
      ['data-mining'], ['kmeans', 'dbscan', 'hierarchical-clustering'], 30),
    T('kmeans', 'K-Means Clustering', 'data-mining', '🎯', '#6d28d9', '#2563eb',
      'Initialise centroids, assign points, move centroids, repeat until convergence.',
      ['centroid', 'wcss', 'inertia', 'elbow method', 'k-means++', 'convergence'],
      ['clustering'], ['dbscan', 'hierarchical-clustering'], 35),
    T('dbscan', 'DBSCAN', 'data-mining', '🌌', '#7e22ce', '#c026d3',
      'Density-based clustering with ε and MinPts: core, border and noise points.',
      ['density', 'epsilon', 'minpts', 'core point', 'border point', 'noise', 'outlier'],
      ['clustering'], ['kmeans', 'hierarchical-clustering'], 35),
    T('hierarchical-clustering', 'Hierarchical Clustering', 'data-mining', '🌳', '#86198f', '#1d4ed8',
      'Agglomerative merging, linkage criteria and reading a dendrogram.',
      ['agglomerative', 'divisive', 'dendrogram', 'linkage', 'single link', 'complete link', 'average link'],
      ['clustering'], ['kmeans', 'dbscan'], 35),
    T('apriori', 'Apriori Algorithm', 'data-mining', '🛒', '#059669', '#0d9488',
      'Candidate generation, support counting and pruning to discover frequent itemsets.',
      ['frequent itemset', 'support', 'candidate', 'pruning', 'downward closure', 'market basket'],
      ['data-mining'], ['association-rules'], 35),
    T('association-rules', 'Association Rules', 'data-mining', '🔗', '#0f766e', '#10b981',
      'Support, confidence and lift: turning frequent itemsets into actionable rules.',
      ['support', 'confidence', 'lift', 'rule', 'antecedent', 'consequent', 'market basket'],
      ['apriori'], ['apriori', 'data-mining'], 30),
    T('time-series', 'Time Series Analysis', 'data-mining', '📉', '#0e7490', '#1e40af',
      'Trend, seasonality and residuals; moving averages and forecasting.',
      ['trend', 'seasonality', 'residual', 'decomposition', 'moving average', 'forecast', 'arima', 'stationarity'],
      ['regression'], ['regression', 'data-mining'], 35),

    // ---- Machine Learning ----
    T('regression', 'Linear & Polynomial Regression', 'machine-learning', '📏', '#1d4ed8', '#0891b2',
      'Fitting lines and curves by least squares, gradient descent, R² and overfitting.',
      ['linear regression', 'least squares', 'mse', 'r squared', 'gradient descent', 'polynomial', 'overfitting'],
      [], ['logistic-regression', 'time-series'], 35),
    T('logistic-regression', 'Logistic Regression', 'machine-learning', '〰️', '#2563eb', '#7c3aed',
      'z = wᵀx + b, sigmoid probabilities, decision boundaries, log-loss and where it fails.',
      ['sigmoid', 'log loss', 'cross entropy', 'decision boundary', 'threshold', 'probability', 'gradient descent'],
      ['regression'], ['classification', 'neural-networks', 'naive-bayes'], 45),
    T('classification', 'Classification & Evaluation', 'machine-learning', '🏷️', '#0284c7', '#4f46e5',
      'Supervised classification workflow, train/test split, confusion matrix, precision & recall.',
      ['supervised', 'confusion matrix', 'precision', 'recall', 'f1', 'accuracy', 'train test split', 'overfitting'],
      [], ['decision-trees', 'naive-bayes', 'logistic-regression'], 35),
    T('decision-trees', 'Decision Trees', 'machine-learning', '🌲', '#15803d', '#2563eb',
      'Entropy, information gain and Gini: how a tree chooses each split.',
      ['entropy', 'information gain', 'gini', 'id3', 'cart', 'split', 'pruning', 'leaf'],
      ['classification'], ['random-forest'], 40),
    T('random-forest', 'Random Forest', 'machine-learning', '🌳', '#166534', '#0d9488',
      'Bootstrap sampling + random feature subsets + majority voting.',
      ['bagging', 'bootstrap', 'ensemble', 'out of bag', 'feature importance', 'majority vote', 'boosting'],
      ['decision-trees'], ['decision-trees', 'classification'], 35),
    T('knn', 'K-Nearest Neighbours', 'machine-learning', '📍', '#4338ca', '#65a30d',
      'Classify a point by a majority vote of its K closest labelled neighbours.',
      ['knn', 'k nearest neighbours', 'distance', 'euclidean', 'lazy learner', 'feature scaling', 'k value'],
      ['classification'], ['svm', 'kmeans', 'classification'], 30),
    T('svm', 'Support Vector Machines', 'machine-learning', '🛡️', '#1e3a8a', '#b45309',
      'Maximum-margin hyperplanes, support vectors, soft margin C and the kernel trick.',
      ['svm', 'margin', 'support vector', 'hyperplane', 'kernel', 'rbf', 'soft margin', 'hinge loss'],
      ['logistic-regression'], ['logistic-regression', 'knn'], 40),
    T('naive-bayes', 'Naive Bayes', 'machine-learning', '🎲', '#0369a1', '#10b981',
      'Bayes theorem, conditional independence and Laplace smoothing.',
      ['bayes theorem', 'prior', 'likelihood', 'posterior', 'laplace smoothing', 'spam filter', 'conditional independence'],
      ['classification'], ['logistic-regression', 'classification'], 35),

    // ---- Deep Learning ----
    T('neural-networks', 'Neural Networks', 'deep-learning', '🕸️', '#db2777', '#7c3aed',
      'Neurons, weights, activations, forward pass and backpropagation.',
      ['neuron', 'perceptron', 'activation', 'relu', 'backpropagation', 'forward pass', 'mlp', 'xor'],
      ['logistic-regression'], ['cnn', 'transformers'], 45),
    T('cnn', 'Convolutional Neural Networks', 'deep-learning', '🖼️', '#be185d', '#2563eb',
      'Kernels sliding over images, feature maps, stride, padding and pooling.',
      ['convolution', 'kernel', 'filter', 'feature map', 'stride', 'padding', 'pooling', 'image'],
      ['neural-networks'], ['neural-networks', 'transformers'], 40),
    T('transformers', 'Transformers & Self-Attention', 'deep-learning', '🔭', '#9333ea', '#ec4899',
      'Tokens, embeddings, Q/K/V, scaled dot-product attention and next-token prediction.',
      ['attention', 'query', 'key', 'value', 'softmax', 'token', 'llm', 'gpt', 'positional encoding'],
      ['neural-networks'], ['embeddings', 'rag'], 45),

    // ---- AI Engineering ----
    T('embeddings', 'Embeddings & Vector Search', 'ai-engineering', '🧭', '#4f46e5', '#0d9488',
      'Text → vectors, cosine similarity, nearest neighbours and vector indexes.',
      ['embedding', 'vector', 'cosine similarity', 'semantic search', 'ann', 'hnsw', 'vector database'],
      ['transformers'], ['rag', 'transformers'], 35),
    T('rag', 'Retrieval-Augmented Generation', 'ai-engineering', '📚', '#7c3aed', '#0891b2',
      'Chunk, embed, index, retrieve and ground an LLM answer in your own documents.',
      ['rag', 'chunking', 'retrieval', 'llm', 'grounding', 'hallucination', 'context window', 'reranking'],
      ['embeddings'], ['embeddings', 'transformers'], 40),

    // ---- SQL ----
    T('sql-joins', 'SQL Joins', 'sql', '🔀', '#0369a1', '#d97706',
      'INNER, LEFT, RIGHT, FULL joins traced row by row, plus how the engine executes them.',
      ['join', 'inner join', 'left join', 'outer join', 'foreign key', 'nested loop', 'hash join', 'null'],
      [], ['database-indexing', 'data-warehousing'], 30),
    T('database-indexing', 'Database Indexing (B+ Trees)', 'sql', '📇', '#1e40af', '#16a34a',
      'Why a full table scan is slow and how a B+ tree finds a row in a few page reads.',
      ['index', 'b-tree', 'b+ tree', 'full table scan', 'clustered index', 'query plan', 'page'],
      ['sql-joins'], ['sql-joins', 'transactions'], 35),
    T('er-modeling', 'ER Modelling & Relational Mapping', 'sql', '🧱', '#0e7490', '#ca8a04',
      'Entities, relationships, cardinality and participation in a Chen diagram — then the 7-step algorithm that turns it into tables.',
      ['er diagram', 'entity', 'relationship', 'cardinality', 'participation', 'weak entity', 'multivalued attribute', 'primary key', 'foreign key', 'relational mapping', 'm:n'],
      [], ['normalization', 'sql-joins'], 35),
    T('normalization', 'Functional Dependencies & Normalisation', 'sql', '🧹', '#155e75', '#dc2626',
      'Attribute closure, candidate keys, 1NF→2NF→3NF→BCNF checks, BCNF decomposition and 3NF synthesis with lossless-join proofs.',
      ['normalization', 'normalisation', 'functional dependency', 'closure', 'candidate key', 'prime attribute', '2nf', '3nf', 'bcnf', 'decomposition', 'lossless join', 'dependency preservation', 'minimal cover', 'anomaly'],
      ['er-modeling'], ['er-modeling', 'database-indexing'], 40),
    T('transactions', 'Transactions, Serializability & 2PL', 'sql', '🔐', '#1e3a8a', '#e11d48',
      'ACID, schedules and conflicts, precedence graphs, recoverability, and a strict two-phase-locking lock manager with deadlock detection.',
      ['transaction', 'acid', 'schedule', 'serializability', 'conflict serializable', 'precedence graph', 'two phase locking', '2pl', 'strict 2pl', 'shared lock', 'exclusive lock', 'deadlock', 'wait-for graph', 'dirty read', 'lost update', 'recoverable', 'cascading abort', 'isolation level'],
      ['sql-joins'], ['database-indexing', 'normalization'], 40),

    // ---- Software Engineering ----
    T('git', 'Git Internals & Branching', 'software-engineering', '🌿', '#c2410c', '#334155',
      'Commits as snapshots, the DAG, branches as pointers, merges and rebases.',
      ['commit', 'branch', 'merge', 'rebase', 'head', 'staging area', 'dag', 'version control'],
      [], ['sdlc', 'docker'], 35),
    T('sdlc', 'SDLC: Waterfall vs Agile/Scrum', 'software-engineering', '🔄', '#0f766e', '#6366f1',
      'Life-cycle phases, sequential vs iterative delivery, Scrum roles, events and artifacts.',
      ['sdlc', 'waterfall', 'agile', 'scrum', 'sprint', 'backlog', 'v-model', 'requirements'],
      [], ['git'], 30),

    // ---- Web & Tech Stack ----
    T('http-lifecycle', 'How a Web Request Works', 'web-tech-stack', '🛰️', '#0891b2', '#334155',
      'DNS → TCP handshake → TLS → HTTP request → server → response → render.',
      ['dns', 'tcp', 'tls', 'https', 'http', 'status code', 'browser', 'server', 'rest', 'api'],
      [], ['docker', 'react-rendering'], 35),
    T('docker', 'Containers & Docker', 'web-tech-stack', '🐳', '#2563eb', '#0ea5e9',
      'Images, layers, containers, namespaces and why containers are not virtual machines.',
      ['container', 'image', 'layer', 'dockerfile', 'namespace', 'cgroup', 'virtual machine', 'registry'],
      ['http-lifecycle'], ['git', 'http-lifecycle'], 35),

    // ---- React ----
    T('react-rendering', 'React Rendering & Reconciliation', 'react', '⚛️', '#0891b2', '#6366f1',
      'Components → virtual DOM → diffing with keys → minimal DOM commits.',
      ['virtual dom', 'reconciliation', 'diffing', 'keys', 'render', 'commit', 'jsx', 'component'],
      ['http-lifecycle'], ['react-hooks'], 35),
    T('react-hooks', 'React State & Hooks', 'react', '🪝', '#0e7490', '#8b5cf6',
      'useState, re-render cycles, batching, closures and useEffect dependency arrays.',
      ['usestate', 'useeffect', 'hooks', 'state', 'props', 're-render', 'stale closure', 'dependency array'],
      ['react-rendering'], ['react-rendering'], 35),

    // ---- Python ----
    T('python-memory', 'Python Names, Objects & Memory', 'python', '🐍', '#1d4ed8', '#ca8a04',
      'Variables are names bound to objects: references, mutability, reference counting and GC.',
      ['reference', 'mutable', 'immutable', 'id', 'is', 'reference counting', 'garbage collection', 'aliasing'],
      [], ['python-generators'], 30),
    T('python-generators', 'Python Iterators & Generators', 'python', '🔁', '#2563eb', '#ca8a04',
      'The iterator protocol, yield, suspended frames and lazy pipelines.',
      ['iterator', 'generator', 'yield', 'next', 'lazy evaluation', 'stopiteration', 'iterable'],
      ['python-memory'], ['python-memory', 'spark'], 30),

    // ---- Computer Systems: CS1050 Computer Organization & Digital Design ----
    T('combinational-logic', 'Combinational Logic & K-Maps', 'computer-systems', '🔣', '#9333ea', '#0891b2',
      'Gates, Boolean algebra, Karnaugh maps, multiplexers and decoders — minimise a 7-segment decoder step by step.',
      ['logic gates', 'boolean algebra', 'karnaugh map', 'k-map', 'minterm', 'prime implicant', 'dont care', 'multiplexer', 'decoder', 'quine mccluskey', 'sop'],
      [], ['binary-adders', 'sequential-logic', 'nanoprocessor'], 35),
    T('binary-adders', 'Binary Adders & 2’s Complement', 'computer-systems', '➕', '#7c3aed', '#ea580c',
      'Half and full adders, ripple-carry vs carry-lookahead, signed add/subtract with 2’s complement and overflow detection.',
      ['half adder', 'full adder', 'ripple carry adder', 'carry lookahead', 'twos complement', 'overflow', 'subtraction', 'propagation delay', 'alu'],
      ['combinational-logic'], ['nanoprocessor', 'sequential-logic'], 35),
    T('sequential-logic', 'Latches, Flip-Flops & Counters', 'computer-systems', '⏱️', '#6d28d9', '#0d9488',
      'Memory from feedback: SR and D latches, edge-triggered D flip-flops, registers, counters, clock dividers and state machines.',
      ['latch', 'flip-flop', 'd flip-flop', 'clock edge', 'register', 'counter', 'setup time', 'clock divider', 'finite state machine', 'timing diagram'],
      ['combinational-logic'], ['nanoprocessor', 'binary-adders'], 35),
    T('nanoprocessor', 'Build a 4-bit Nanoprocessor', 'computer-systems', '🔲', '#581c87', '#f59e0b',
      'A complete 4-bit CPU — program counter, ROM, instruction decoder, register bank and add/sub unit — executing real programs cycle by cycle.',
      ['processor', 'datapath', 'control unit', 'program counter', 'instruction decoder', 'register bank', 'rom', 'jump', 'vhdl', 'fetch decode execute'],
      ['binary-adders', 'sequential-logic'], ['combinational-logic'], 40),

    // ---- Computer Systems: CS2053 Computer Architecture ----
    T('risc-v-isa', 'RISC-V Instruction Set & Addressing', 'computer-systems', '🧬', '#7e22ce', '#2563eb',
      'How RISC-V encodes instructions (R/I/S/B/U/J formats), its addressing modes, and a single-cycle machine running real code.',
      ['risc-v', 'isa', 'instruction format', 'opcode', 'funct3', 'immediate', 'addressing mode', 'pc-relative', 'load store', 'assembly', 'machine code'],
      ['nanoprocessor'], ['pipelining', 'cpu-performance'], 40),
    T('pipelining', 'Pipelining & Hazards', 'computer-systems', '🏭', '#6b21a8', '#f97316',
      'The 5-stage RISC pipeline cycle by cycle: data hazards, forwarding, load-use stalls and control hazards.',
      ['pipeline', 'if id ex mem wb', 'data hazard', 'forwarding', 'bypassing', 'stall', 'bubble', 'control hazard', 'flush', 'cpi', 'structural hazard'],
      ['risc-v-isa'], ['branch-prediction', 'cpu-performance', 'cache-memory'], 40),
    T('branch-prediction', 'Branch Prediction (2-bit & gshare)', 'computer-systems', '🔮', '#86198f', '#0ea5e9',
      'Static, 1-bit, 2-bit saturating and gshare predictors raced on real branch patterns — with BHT, GHR and BTB explained.',
      ['branch prediction', 'gshare', 'global history register', 'pattern history table', 'bht', 'btb', 'saturating counter', 'misprediction penalty', 'control hazard'],
      ['pipelining'], ['cpu-performance'], 35),
    T('cache-memory', 'Cache Memory', 'computer-systems', '🗄️', '#9d174d', '#0d9488',
      'Tag, index and offset; direct-mapped vs set-associative caches with LRU, hit/miss types and average memory access time.',
      ['cache', 'hit', 'miss', 'tag', 'index', 'offset', 'direct mapped', 'set associative', 'lru', 'locality', 'amat', 'write back', 'memory hierarchy'],
      ['risc-v-isa'], ['pipelining', 'cpu-performance', 'virtual-memory'], 40),
    T('cpu-performance', 'CPU Performance & Benchmarking', 'computer-systems', '📊', '#4c1d95', '#16a34a',
      'CPU time = IC × CPI × clock period, Amdahl’s law, MIPS pitfalls and how benchmarks (SPEC, geometric mean) compare machines.',
      ['cpu time', 'cpi', 'clock rate', 'instruction count', 'amdahl law', 'speedup', 'benchmark', 'spec', 'geometric mean', 'mips', 'throughput', 'latency'],
      ['risc-v-isa'], ['pipelining', 'cache-memory', 'branch-prediction'], 30),
    T('cpu-scheduling', 'CPU Scheduling', 'computer-systems', '⏱️', '#0f766e', '#f59e0b',
      'FCFS, SJF, SRTF, priority and round robin drawn as Gantt charts, with waiting, turnaround and response times.',
      ['cpu scheduling', 'fcfs', 'sjf', 'srtf', 'round robin', 'time quantum', 'priority scheduling', 'gantt chart', 'waiting time', 'turnaround time', 'response time', 'convoy effect', 'starvation', 'aging', 'context switch', 'preemptive'],
      [], ['process-synchronization', 'deadlocks'], 35),
    T('process-synchronization', 'Process Synchronisation & Semaphores', 'computer-systems', '🚦', '#9a3412', '#2563eb',
      'Race conditions, critical sections, mutexes and semaphores — with producer–consumer and readers–writers run instruction by instruction.',
      ['race condition', 'critical section', 'mutual exclusion', 'semaphore', 'mutex', 'wait', 'signal', 'producer consumer', 'bounded buffer', 'readers writers', 'starvation', 'atomic', 'busy waiting', 'monitor'],
      ['cpu-scheduling'], ['deadlocks', 'transactions'], 40),
    T('deadlocks', 'Deadlocks & the Banker’s Algorithm', 'computer-systems', '🔒', '#7f1d1d', '#16a34a',
      'The four Coffman conditions, resource-allocation graphs, Banker’s safety and request algorithms, and deadlock detection.',
      ['deadlock', 'coffman conditions', 'mutual exclusion', 'hold and wait', 'no preemption', 'circular wait', 'resource allocation graph', 'bankers algorithm', 'safe state', 'safe sequence', 'need matrix', 'deadlock detection', 'deadlock avoidance', 'deadlock prevention'],
      ['process-synchronization'], ['process-synchronization', 'transactions'], 35),
    T('virtual-memory', 'Virtual Memory & Page Replacement', 'computer-systems', '📑', '#3730a3', '#db2777',
      'Paging, page tables and the TLB, then FIFO, LRU, OPT and Clock replacement — including Belady’s anomaly.',
      ['virtual memory', 'paging', 'page table', 'page fault', 'tlb', 'frame', 'page replacement', 'fifo', 'lru', 'optimal', 'clock', 'second chance', 'belady anomaly', 'thrashing', 'working set', 'effective access time', 'demand paging'],
      ['cache-memory'], ['cache-memory', 'cpu-scheduling'], 40),
    T('hypothesis-testing', 'Hypothesis Testing (z, t, χ², F)', 'mathematics', '⚖️', '#c2410c', '#2563eb',
      'H₀ vs H₁, test statistics, critical regions and p-values for means, proportions, paired data and variances — with Type I/II errors and power.',
      ['hypothesis testing', 'null hypothesis', 'alternative hypothesis', 'p-value', 'significance level', 'type i error', 'type ii error', 'power', 'z test', 't test', 'paired t test', 'welch', 'pooled variance', 'proportion test', 'chi-square test', 'f test', 'critical region', 'one tailed', 'two tailed', 'degrees of freedom'],
      [], ['laplace-transform', 'regression'], 40),
    T('laplace-transform', 'Laplace Transform & ODEs', 'mathematics', '🌀', '#9a3412', '#0891b2',
      'F(s) as an area under e^{-st}f(t), the transform table and shift theorems, partial fractions, and solving initial-value problems step by step.',
      ['laplace transform', 'inverse laplace', 'partial fractions', 'shifting theorem', 'unit step', 'heaviside', 'convolution', 'transfer function', 'initial value problem', 'differential equation', 'poles', 'gamma function', 'periodic function'],
      [], ['hypothesis-testing'], 40),
    T('search-algorithms', 'Search Algorithms (BFS, UCS, A*)', 'artificial-intelligence', '🧭', '#be123c', '#7c3aed',
      'State-space search on a grid: frontier and explored set for BFS, DFS, uniform-cost, greedy best-first and A*, with admissible and consistent heuristics.',
      ['search', 'state space', 'bfs', 'breadth first search', 'dfs', 'depth first search', 'uniform cost search', 'ucs', 'dijkstra', 'greedy best first', 'a star', 'a*', 'heuristic', 'admissible', 'consistent', 'manhattan distance', 'frontier', 'open list', 'closed list', 'completeness', 'optimality', 'branching factor', 'iterative deepening'],
      [], ['ai-planning', 'mdp-value-iteration'], 40),
    T('ai-planning', 'Automated Planning (STRIPS & PDDL)', 'artificial-intelligence', '🗺️', '#9f1239', '#0d9488',
      'Write a domain and problem in PDDL, ground the actions, and watch a forward state-space planner apply preconditions, add and delete lists until the goal holds.',
      ['planning', 'automated planning', 'pddl', 'strips', 'domain file', 'problem file', 'precondition', 'effect', 'add list', 'delete list', 'grounding', 'forward search', 'state space planning', 'wumpus world', 'goal state', 'plan', 'frame problem', 'contingent planning', 'partial observability'],
      ['search-algorithms'], ['search-algorithms', 'mdp-value-iteration'], 40),
    T('mdp-value-iteration', 'MDPs & Value Iteration', 'artificial-intelligence', '🎲', '#7c2d12', '#be123c',
      'Markov decision processes on a grid world: stochastic transitions, rewards, discount, Bellman updates sweep by sweep, policy extraction and policy iteration.',
      ['markov decision process', 'mdp', 'value iteration', 'policy iteration', 'bellman equation', 'utility', 'discount factor', 'gamma', 'reward', 'policy', 'transition model', 'q value', 'grid world', 'stochastic', 'convergence', 'epsilon', 'reinforcement learning', 'living reward'],
      ['search-algorithms'], ['ai-planning', 'search-algorithms'], 40)
  ];

  VCS.paths = [
    { id: 'bigdata', name: 'Big Data path', desc: 'Distributed storage → distributed compute → streaming.', steps: ['hadoop', 'hdfs', 'mapreduce', 'spark', 'kafka'] },
    { id: 'ml', name: 'Machine Learning path', desc: 'From fitting a line to deep networks.', steps: ['regression', 'logistic-regression', 'decision-trees', 'random-forest', 'neural-networks'] },
    { id: 'mining', name: 'Data Mining path', desc: 'Patterns first, then groups.', steps: ['data-mining', 'apriori', 'association-rules', 'clustering', 'kmeans', 'dbscan', 'hierarchical-clustering'] },
    { id: 'classifiers', name: 'Classifier toolbox', desc: 'Every major classifier and how to evaluate it.', steps: ['classification', 'knn', 'naive-bayes', 'logistic-regression', 'svm', 'decision-trees'] },
    { id: 'streaming', name: 'Real-time analytics pipeline', desc: 'Ingest events, process them, analyse them.', steps: ['kafka', 'spark', 'data-warehousing', 'time-series'] },
    { id: 'deep', name: 'Into deep learning', desc: 'From one neuron to the architecture behind LLMs.', steps: ['logistic-regression', 'neural-networks', 'cnn', 'transformers'] },
    { id: 'llm-apps', name: 'AI Engineering: LLM apps', desc: 'How assistants answer from your own documents.', steps: ['transformers', 'embeddings', 'rag'] },
    { id: 'databases', name: 'Databases & analytics', desc: 'Query relational data fast, then warehouse it.', steps: ['er-modeling', 'normalization', 'sql-joins', 'database-indexing', 'transactions', 'data-warehousing'] },
    { id: 'web', name: 'Full-stack web', desc: 'From a URL to a rendered React UI, shipped in a container.', steps: ['http-lifecycle', 'react-rendering', 'react-hooks', 'docker'] },
    { id: 'engineering', name: 'Shipping software', desc: 'Version control, process and packaging.', steps: ['git', 'sdlc', 'docker'] },
    { id: 'python', name: 'Python under the hood', desc: 'The object model and lazy iteration.', steps: ['python-memory', 'python-generators'] },
    { id: 'hardware', name: 'From gates to a CPU', desc: 'Build a processor from logic gates, then make it fast.', steps: ['combinational-logic', 'binary-adders', 'sequential-logic', 'nanoprocessor', 'risc-v-isa', 'pipelining', 'branch-prediction', 'cache-memory', 'cpu-performance'] },
    { id: 'os', name: 'Operating systems', desc: 'Share one CPU and one memory safely among many programs.', steps: ['cpu-scheduling', 'process-synchronization', 'deadlocks', 'virtual-memory'] },
    { id: 'ai', name: 'Classical AI', desc: 'Search for a path, plan with actions, then decide under uncertainty.', steps: ['search-algorithms', 'ai-planning', 'mdp-value-iteration'] }
  ];

  /* ---- Curriculum: semesters → modules → topics ----------------------------------------
     A module lists the topic ids that cover it (new or shared). status: 'complete' when all of
     its topics are built, 'planned' while it is still being written (plan = upcoming titles). */
  const M = (code, name, cat, topics, status, plan) => ({ code, name, cat, topics: topics || [], status: status || 'planned', plan: plan || [] });
  VCS.semesters = [
    { n: 3, modules: [
      M('CS1050', 'Computer Organization & Digital Design', 'computer-systems', ['combinational-logic', 'binary-adders', 'sequential-logic', 'nanoprocessor'], 'complete'),
      M('CS2053', 'Computer Architecture', 'computer-systems', ['risc-v-isa', 'pipelining', 'branch-prediction', 'cache-memory', 'cpu-performance'], 'complete'),
      M('', 'Database Systems', 'sql', ['er-modeling', 'normalization', 'sql-joins', 'database-indexing', 'transactions'], 'complete'),
      M('', 'Operating Systems', 'computer-systems', ['cpu-scheduling', 'process-synchronization', 'deadlocks', 'virtual-memory'], 'complete'),
      M('MA3014', 'Applied Statistics & Engineering Maths', 'mathematics', ['hypothesis-testing', 'laplace-transform'], 'complete'),
      M('', 'Artificial Intelligence', 'artificial-intelligence', ['search-algorithms', 'ai-planning', 'mdp-value-iteration'], 'complete')
    ] },
    { n: 4, modules: [
      M('', 'Data Science', 'data-mining', [], 'planned'), M('', 'Graph Theory', 'algorithms-theory', [], 'planned'),
      M('', 'IoT Devices', 'computer-systems', [], 'planned'), M('', 'Linear Algebra', 'mathematics', [], 'planned'),
      M('', 'Machine Learning', 'machine-learning', ['regression', 'logistic-regression', 'classification', 'decision-trees', 'random-forest', 'knn', 'svm', 'naive-bayes'], 'planned'),
      M('', 'Programming Languages', 'algorithms-theory', ['python-memory', 'python-generators'], 'planned'), M('', 'Software Engineering', 'software-engineering', ['git', 'sdlc'], 'planned'),
      M('', 'Statistics', 'mathematics', [], 'planned'), M('', 'Theory of Computing', 'algorithms-theory', [], 'planned'),
      M('', 'Sport & Sustainability (HM)', 'humanities-management', [], 'planned')
    ] },
    { n: 5, modules: [
      M('', 'Business Economics', 'humanities-management', [], 'planned'), M('', 'Calculus', 'mathematics', [], 'planned'),
      M('', 'Data Science & Engineering Project', 'software-engineering', ['http-lifecycle', 'docker', 'react-rendering', 'react-hooks'], 'planned'),
      M('', 'Data Mining', 'data-mining', ['data-mining', 'clustering', 'kmeans', 'dbscan', 'hierarchical-clustering', 'apriori', 'association-rules', 'time-series'], 'planned'),
      M('CS3630', 'Deep Neural Networks', 'deep-learning', ['neural-networks', 'cnn', 'transformers'], 'planned'),
      M('', 'Numerical Methods', 'mathematics', [], 'planned'), M('', 'Operations Research', 'mathematics', [], 'planned'),
      M('', 'Professional English', 'humanities-management', [], 'planned')
    ] },
    { n: 6, modules: [
      M('', 'Data Visualization', 'data-mining', [], 'planned'), M('', 'Engineer & Society', 'humanities-management', [], 'planned'),
      M('', 'Human–Computer Interaction', 'software-engineering', [], 'planned'), M('', 'Humanities Electives', 'humanities-management', [], 'planned')
    ] },
    { n: 7, modules: [
      M('CS4523', 'Advanced Algorithms', 'algorithms-theory', [], 'planned'), M('CS4533', 'Parallel & Concurrent Programming', 'computer-systems', [], 'planned'),
      M('CS4661', 'Natural Language Processing', 'artificial-intelligence', ['embeddings', 'transformers', 'rag'], 'planned'), M('CS4681', 'Advanced Machine Learning', 'machine-learning', [], 'planned'),
      M('MA4160', 'Advanced Operational Research', 'mathematics', [], 'planned'), M('MN4063', 'Organizational Behaviour & Management', 'humanities-management', [], 'planned')
    ] },
    { n: 8, modules: [
      M('', 'Big Data Analytics', 'data-engineering', ['hadoop', 'hdfs', 'mapreduce', 'spark', 'kafka', 'data-warehousing'], 'planned'), M('', 'Compiler Design', 'algorithms-theory', [], 'planned'),
      M('', 'Distributed Systems', 'computer-systems', [], 'planned'), M('', 'Human Resource Management', 'humanities-management', [], 'planned'),
      M('', 'Quality Engineering', 'software-engineering', [], 'planned')
    ] }
  ];

  // difficulty level (default Intermediate)
  const LEVEL = {
    kafka: 'Intermediate', hadoop: 'Beginner', hdfs: 'Intermediate', mapreduce: 'Intermediate', spark: 'Advanced',
    'data-warehousing': 'Beginner', 'data-mining': 'Beginner', clustering: 'Beginner', kmeans: 'Beginner', dbscan: 'Intermediate',
    'hierarchical-clustering': 'Intermediate', apriori: 'Intermediate', 'association-rules': 'Beginner', 'time-series': 'Intermediate',
    regression: 'Beginner', 'logistic-regression': 'Intermediate', classification: 'Beginner', 'decision-trees': 'Intermediate',
    'random-forest': 'Intermediate', knn: 'Beginner', svm: 'Advanced', 'naive-bayes': 'Intermediate', 'neural-networks': 'Intermediate',
    cnn: 'Advanced', transformers: 'Advanced', embeddings: 'Intermediate', rag: 'Intermediate', 'sql-joins': 'Beginner', 'er-modeling': 'Beginner', normalization: 'Intermediate', transactions: 'Intermediate',
    'database-indexing': 'Intermediate', git: 'Beginner', sdlc: 'Beginner', 'http-lifecycle': 'Beginner', docker: 'Intermediate',
    'react-rendering': 'Intermediate', 'react-hooks': 'Intermediate', 'python-memory': 'Beginner', 'python-generators': 'Intermediate',
    'combinational-logic': 'Beginner', 'binary-adders': 'Beginner', 'sequential-logic': 'Intermediate', nanoprocessor: 'Intermediate',
    'risc-v-isa': 'Intermediate', pipelining: 'Intermediate', 'branch-prediction': 'Advanced', 'cache-memory': 'Intermediate', 'cpu-performance': 'Beginner', 'cpu-scheduling': 'Beginner', 'process-synchronization': 'Intermediate', deadlocks: 'Intermediate', 'virtual-memory': 'Intermediate', 'hypothesis-testing': 'Intermediate', 'laplace-transform': 'Intermediate', 'search-algorithms': 'Beginner', 'ai-planning': 'Intermediate', 'mdp-value-iteration': 'Intermediate'
  };
  VCS.topics.forEach(t => { t.level = LEVEL[t.id] || 'Intermediate'; t.status = 'complete'; });

  VCS.topicById = Object.fromEntries(VCS.topics.map(t => [t.id, t]));
  VCS.catById = Object.fromEntries(VCS.categories.map(c => [c.id, c]));
})();
