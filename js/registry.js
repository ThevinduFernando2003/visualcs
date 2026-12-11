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
    { id: 'python', name: 'Python', short: 'Python', color: '#1d4ed8', icon: '🐍', blurb: 'What Python actually does with names, objects and iteration.' }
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
      ['sql-joins'], ['sql-joins'], 35),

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
      ['python-memory'], ['python-memory', 'spark'], 30)
  ];

  VCS.paths = [
    { id: 'bigdata', name: 'Big Data path', desc: 'Distributed storage → distributed compute → streaming.', steps: ['hadoop', 'hdfs', 'mapreduce', 'spark', 'kafka'] },
    { id: 'ml', name: 'Machine Learning path', desc: 'From fitting a line to deep networks.', steps: ['regression', 'logistic-regression', 'decision-trees', 'random-forest', 'neural-networks'] },
    { id: 'mining', name: 'Data Mining path', desc: 'Patterns first, then groups.', steps: ['data-mining', 'apriori', 'association-rules', 'clustering', 'kmeans', 'dbscan', 'hierarchical-clustering'] },
    { id: 'classifiers', name: 'Classifier toolbox', desc: 'Every major classifier and how to evaluate it.', steps: ['classification', 'knn', 'naive-bayes', 'logistic-regression', 'svm', 'decision-trees'] },
    { id: 'streaming', name: 'Real-time analytics pipeline', desc: 'Ingest events, process them, analyse them.', steps: ['kafka', 'spark', 'data-warehousing', 'time-series'] },
    { id: 'deep', name: 'Into deep learning', desc: 'From one neuron to the architecture behind LLMs.', steps: ['logistic-regression', 'neural-networks', 'cnn', 'transformers'] },
    { id: 'llm-apps', name: 'AI Engineering: LLM apps', desc: 'How assistants answer from your own documents.', steps: ['transformers', 'embeddings', 'rag'] },
    { id: 'databases', name: 'Databases & analytics', desc: 'Query relational data fast, then warehouse it.', steps: ['sql-joins', 'database-indexing', 'data-warehousing'] },
    { id: 'web', name: 'Full-stack web', desc: 'From a URL to a rendered React UI, shipped in a container.', steps: ['http-lifecycle', 'react-rendering', 'react-hooks', 'docker'] },
    { id: 'engineering', name: 'Shipping software', desc: 'Version control, process and packaging.', steps: ['git', 'sdlc', 'docker'] },
    { id: 'python', name: 'Python under the hood', desc: 'The object model and lazy iteration.', steps: ['python-memory', 'python-generators'] }
  ];

  // difficulty level (default Intermediate)
  const LEVEL = {
    kafka: 'Intermediate', hadoop: 'Beginner', hdfs: 'Intermediate', mapreduce: 'Intermediate', spark: 'Advanced',
    'data-warehousing': 'Beginner', 'data-mining': 'Beginner', clustering: 'Beginner', kmeans: 'Beginner', dbscan: 'Intermediate',
    'hierarchical-clustering': 'Intermediate', apriori: 'Intermediate', 'association-rules': 'Beginner', 'time-series': 'Intermediate',
    regression: 'Beginner', 'logistic-regression': 'Intermediate', classification: 'Beginner', 'decision-trees': 'Intermediate',
    'random-forest': 'Intermediate', knn: 'Beginner', svm: 'Advanced', 'naive-bayes': 'Intermediate', 'neural-networks': 'Intermediate',
    cnn: 'Advanced', transformers: 'Advanced', embeddings: 'Intermediate', rag: 'Intermediate', 'sql-joins': 'Beginner',
    'database-indexing': 'Intermediate', git: 'Beginner', sdlc: 'Beginner', 'http-lifecycle': 'Beginner', docker: 'Intermediate',
    'react-rendering': 'Intermediate', 'react-hooks': 'Intermediate', 'python-memory': 'Beginner', 'python-generators': 'Intermediate'
  };
  VCS.topics.forEach(t => { t.level = LEVEL[t.id] || 'Intermediate'; t.status = 'complete'; });

  VCS.topicById = Object.fromEntries(VCS.topics.map(t => [t.id, t]));
  VCS.catById = Object.fromEntries(VCS.categories.map(c => [c.id, c]));
})();
