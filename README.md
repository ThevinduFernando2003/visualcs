<div align="center">

# VisualCS

### See how Kafka, Spark, K-Means, Transformers, SQL joins & React *actually* work

**An interactive visual textbook and exam-prep library for computer science. Free, open source, no install, works offline.**

[**▶ Open the live site**](https://thevindufernando2003.github.io/visualcs/) · [Concept map](https://thevindufernando2003.github.io/visualcs/concept-map.html) · [Code Lab](https://thevindufernando2003.github.io/visualcs/code-lab.html) · [Mock exam](https://thevindufernando2003.github.io/visualcs/mock-exam.html) · [Cheat sheets](https://thevindufernando2003.github.io/visualcs/cheatsheets.html)

🌐 **Live site:** https://thevindufernando2003.github.io/visualcs/

🤝 **Let’s build it together.** VisualCS is open to collaborators: fork it, add or improve a topic, and [open a pull request](https://github.com/ThevinduFernando2003/visualcs/pulls). See [how to contribute](#contributing).

[![CI](https://github.com/ThevinduFernando2003/visualcs/actions/workflows/ci.yml/badge.svg)](https://github.com/ThevinduFernando2003/visualcs/actions/workflows/ci.yml)
[![Pages](https://github.com/ThevinduFernando2003/visualcs/actions/workflows/pages.yml/badge.svg)](https://thevindufernando2003.github.io/visualcs/)
![Topics](https://img.shields.io/badge/topics-325-6366f1)
![Dependencies](https://img.shields.io/badge/dependencies-0-16a34a)
[![Code: MIT](https://img.shields.io/badge/code-MIT-blue)](LICENSE)
[![Content: CC BY-SA 4.0](https://img.shields.io/badge/content-CC%20BY--SA%204.0-orange)](LICENSE-CONTENT)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen)](CONTRIBUTING.md)

<img src="assets/demo/kafka-sim.png" alt="Kafka simulation: producers hashing keys to partitions, brokers with leader and follower replicas, consumer groups with offsets" width="860">

</div>

---

## Why VisualCS?

Most resources either **tell** you how something works (a wall of text) or **show** one animation and stop. VisualCS does what a great lecturer does on a whiteboard, for every topic:

1. **Understand** it in 30 seconds, in plain language.
2. **See** the real internal mechanism, step by step, in an interactive simulation you can play, pause, rewind and break.
3. **Work through** a complete example with real numbers. Every value is computed by the same code the simulation uses, so text and demo always agree.
4. **Write the exam answer.** You get high-yield definitions, 2/5/10-mark model answers, marking points and must-use keywords.
5. **Test yourself** with a quiz that explains why the right answer is right *and* why each wrong option is wrong.

> **The one rule:** show how things work, don’t just tell. Simplify the language, never the mechanism.

## What’s inside

| | |
|---|---|
| 🧠 **325 topics, 11 subjects, 62 areas** | Data engineering, data mining, ML, deep learning, AI engineering, SQL, software engineering, web, React, Python, computer systems, maths, algorithms, AI, management |
| ▶️ **Real simulations** | Kafka uses Kafka’s actual murmur2 partitioner; MapReduce uses Hadoop’s `HashPartitioner`; the SVM is solved with SMO; the B+ tree really splits |
| 🧩 **13 sections per topic (A–M)** | Overview, analogy, architecture, simulation, mechanism, terminology, worked example, comparisons, pros/cons, exam prep, quiz, explain-it-back, cheat sheet |
| 📝 **Exam suite** | 2-, 5- and 10-mark questions with model answers, marking schemes, keywords and numerical problems |
| ✅ **3424 quiz questions** | MCQ, true/false, fill-in, numerical, arrange-the-steps, match, scenarios |
| 🗺️ **Concept map & learning paths** | See how Kafka → Spark → warehousing connect, or regression → neural networks → transformers |
| 🧬 **Code Lab** | Paste Python, C, C++, Java, JavaScript, Go or pseudocode and see its tokens, parse tree, AST, control-flow graph, flowchart, basic blocks, dominator tree, control and data dependence, call graph, expression DAG and three-address code, or translate it to pseudocode, Python or JavaScript |
| 📊 **Dashboard** | Progress, quiz scores, weak topics, bookmarks, streak, revision checklist, JSON export/import (all stored locally) |
| 🧪 **Mock exams** | Timed mixed-topic papers with auto-marking and model answers |
| 🌏 **Sinhala & Tamil** | Interface, section headings and core glossary terms, always shown alongside the English term |
| ♿ **Accessible** | Keyboard controls (Space, ←, →, R), shapes as well as colours, reduced-motion support, ARIA live narration |
| 🖨️ **Print-ready** | Any topic prints as clean revision notes |

## Topics

<!-- topics:start -->
| Subject | Area | Topics |
|---|---|---|
| 🧮 Mathematics | Statistics & Probability | [Descriptive Statistics & Distributions](topics/data-science/descriptive-statistics.html) · [Data Collection & Sampling](topics/data-science/sampling.html) · [Discrete Distributions: Geometric, Negative Binomial, Hypergeometric](topics/mathematics/discrete-distributions.html) · [Continuous Distributions: Exponential, Gamma, χ² and F](topics/mathematics/continuous-distributions.html) · [Confidence Intervals: Means, Proportions, Variances](topics/mathematics/confidence-intervals.html) · [Correlation & Agreement (Pearson, Spearman, Kappa)](topics/data-science/correlation.html) · [Hypothesis Testing (z, t, χ², F)](topics/mathematics/hypothesis-testing.html) · [Chi-Square Tests: Association & Goodness of Fit](topics/mathematics/chi-square-tests.html) · [Simple Linear Regression: Inference & Prediction](topics/mathematics/regression-inference.html) |
|  | Linear Algebra | [Groups, Fields & Modular Arithmetic](topics/mathematics/groups-fields.html) · [Vector Spaces, Span & Basis](topics/mathematics/vector-spaces.html) · [Gaussian Elimination, RREF & Rank](topics/mathematics/gaussian-elimination.html) · [Linear Maps, Kernel & Rank–Nullity](topics/mathematics/linear-transformations.html) · [Inner Products, Gram–Schmidt & Least Squares](topics/mathematics/gram-schmidt.html) · [Eigenvalues & Diagonalisation](topics/mathematics/eigenvalues.html) · [SVD & Principal Component Analysis](topics/mathematics/svd-pca.html) |
|  | Calculus & Differential Equations | [Laplace Transform & ODEs](topics/mathematics/laplace-transform.html) · [Jordan Form & Systems of Linear ODEs](topics/mathematics/linear-odes.html) |
|  | Vector Calculus | [Space Curves: Arc Length, TNB Frame, Curvature & Torsion](topics/mathematics/space-curves.html) · [Multiple Integrals: Polar, Cylindrical, Spherical & Jacobians](topics/mathematics/multiple-integrals.html) · [Line Integrals, Conservative Fields & Green’s Theorem](topics/mathematics/line-integrals.html) · [Surface Integrals, Stokes’ & Divergence Theorems](topics/mathematics/surface-integrals.html) |
|  | Complex Analysis | [Complex Functions: Cauchy–Riemann, Analytic & Harmonic Functions](topics/mathematics/complex-functions.html) · [Contour Integrals, Cauchy’s Theorem & Laurent Series](topics/mathematics/cauchy-integrals.html) · [Residue Theorem & Real Integrals](topics/mathematics/residues.html) |
|  | Numerical Methods | [Root Finding: Bisection, Fixed Point, Newton & Secant](topics/mathematics/root-finding.html) · [Linear Systems: LU, Pivoting & Iterative Methods](topics/mathematics/lu-iterative.html) · [Cubic Spline Interpolation](topics/mathematics/cubic-splines.html) · [ODE Solvers: Euler, Runge–Kutta & Adams](topics/mathematics/ode-ivp.html) · [Boundary Value Problems: Shooting & Finite Differences](topics/mathematics/bvp-methods.html) · [Numerical Optimisation: Golden Section, Newton & Steepest Ascent](topics/mathematics/numerical-optimisation.html) |
|  | Operations Research | [The Simplex Method: Tableaux, Big-M, Two-Phase & Dual Simplex](topics/mathematics/simplex-method.html) · [LP Duality & Sensitivity Analysis](topics/mathematics/lp-duality-sensitivity.html) · [Integer Programming & Branch and Bound](topics/mathematics/integer-programming.html) · [Transportation & Transshipment Problems](topics/mathematics/transportation-problem.html) · [Assignment Problem: The Hungarian Method](topics/mathematics/assignment-problem.html) · [Maximum Flow & Minimum Cut](topics/algorithms-theory/max-flow.html) |
|  | Stochastic & Applied OR | [Dynamic Programming in OR: Stages, States & Recursion](topics/mathematics/or-dynamic-programming.html) · [Markov Chains: Transitions, Steady State & Absorption](topics/mathematics/markov-chains.html) · [Classical Optimisation: Hessians, Lagrange Multipliers & KKT](topics/mathematics/classical-optimisation.html) · [Inventory Models: EOQ, Discounts, Shortages & Newsvendor](topics/mathematics/inventory-models.html) · [Monte Carlo Simulation: Random Numbers, Queues & Policies](topics/mathematics/monte-carlo-simulation.html) · [Replacement & Maintenance Analysis](topics/mathematics/replacement-analysis.html) · [Sequencing: Priority Rules & Johnson’s Algorithm](topics/mathematics/job-sequencing.html) · [Decision Analysis: Criteria, EMV, EVPI & Decision Trees](topics/mathematics/decision-analysis.html) |
|  | Graph Theory | [Graphs: Matrices, Walks & Isomorphism](topics/algorithms-theory/graph-representations.html) · [Euler Circuits & the Chinese Postman](topics/algorithms-theory/euler-paths.html) · [Hamiltonian Cycles & the Travelling Salesman](topics/algorithms-theory/hamiltonian-tsp.html) · [Graph Colouring & Chromatic Polynomials](topics/algorithms-theory/graph-coloring.html) · [Shortest Paths: Dijkstra & Bellman–Ford](topics/algorithms-theory/shortest-paths.html) · [Trees & Minimum Spanning Trees](topics/algorithms-theory/minimum-spanning-trees.html) · [Rooted Trees, BSTs & Traversals](topics/algorithms-theory/binary-trees.html) |
| 🧭 Algorithms & Data Structures | Advanced Algorithms & Data Structures | [Treaps: Randomised Search Trees](topics/algorithms-theory/treaps.html) · [Red-Black Trees](topics/algorithms-theory/red-black-trees.html) · [B-Trees for Disk Storage](topics/algorithms-theory/b-trees.html) · [Splay Trees](topics/algorithms-theory/splay-trees.html) · [Binary Decision Diagrams](topics/algorithms-theory/binary-decision-diagrams.html) · [Amortised Analysis](topics/algorithms-theory/amortized-analysis.html) · [Randomised Algorithms](topics/algorithms-theory/randomized-algorithms.html) · [Dynamic Programming](topics/algorithms-theory/dynamic-programming.html) · [All-Pairs Shortest Paths](topics/algorithms-theory/all-pairs-shortest-paths.html) · [Independent Sets & Balanced Colouring](topics/algorithms-theory/independent-sets.html) · [Triangle Counting & Clustering](topics/algorithms-theory/triangle-counting.html) · [Multithreaded Algorithms: Work & Span](topics/algorithms-theory/multithreaded-algorithms.html) · [Parallel Merge Sort, Matrix Multiply & Scan](topics/algorithms-theory/parallel-divide-and-conquer.html) |
|  | Advanced Data Structures | [AVL Trees: Balance Factors & Rotations](topics/algorithms-theory/avl-trees.html) · [Leftist Trees: s-Values, Meld & Delete-Min](topics/algorithms-theory/leftist-trees.html) · [Binomial Heaps: Lazy Meld & Pairwise Combine](topics/algorithms-theory/binomial-heaps.html) · [Fibonacci Heaps: Cascading Cuts & Amortized Bounds](topics/algorithms-theory/fibonacci-heaps.html) · [Pairing Heaps: Compare-Link & Two-Pass Remove-Min](topics/algorithms-theory/pairing-heaps.html) · [Interval Heaps: Double-Ended Priority Queues](topics/algorithms-theory/interval-heaps.html) · [External Sorting: Runs, Loser Trees & Optimal Merging](topics/algorithms-theory/external-sorting-loser-trees.html) · [Bloom Filters: Bits, Hashes & False Positives](topics/algorithms-theory/bloom-filters.html) · [Tries & Suffix Trees: Prefixes, Patterns & Repeats](topics/algorithms-theory/tries-suffix-trees.html) · [Segment & Interval Trees: Stabbing Queries](topics/algorithms-theory/segment-interval-trees.html) · [Priority Search Trees: Three-Sided Range Queries](topics/algorithms-theory/priority-search-trees.html) · [k-d Trees, Quadtrees & R-Trees: Spatial Indexing](topics/algorithms-theory/kd-quad-r-trees.html) |
|  | Theory of Computation | [Finite Automata: Products, Minimisation & Myhill–Nerode](topics/algorithms-theory/finite-automata-theory.html) · [Pushdown Automata: Stacks, Nondeterminism & CFG → PDA](topics/algorithms-theory/pushdown-automata.html) · [Chomsky Normal Form & the CYK Algorithm](topics/algorithms-theory/cnf-cyk.html) · [Turing Machines: Tapes, Runs & Universality](topics/algorithms-theory/turing-machines.html) · [Decidability: The Halting Problem, Reductions & Rice](topics/algorithms-theory/decidability.html) · [Program Analysis: Parse Trees, ASTs, CFGs & Call Graphs](topics/algorithms-theory/program-analysis-graphs.html) |
| 📊 Data Science | Data Preparation | [Data Cleaning & Pre-processing](topics/data-science/data-preprocessing.html) |
|  | Exploration & Visualisation | [Data Visualisation & Dashboards](topics/data-science/data-visualization.html) |
|  | Visualisation Design | [What, Why, How & the Nested Model](topics/data-science/vis-analysis-framework.html) · [Visual Perception for Visualisation](topics/data-science/visual-perception.html) · [Charts for Tables: Keys & Values](topics/data-science/tabular-idioms.html) · [Network, Tree & Map Visualisation](topics/data-science/network-spatial-vis.html) · [Interaction & Multiple Views](topics/data-science/interactive-views.html) · [Design Principles: Tufte & van Wijk](topics/data-science/vis-design-principles.html) |
|  | Data Mining | [Data Mining & KDD](topics/data-mining/data-mining.html) · [Similarity & Distance Measures](topics/data-mining/proximity-measures.html) · [Apriori Algorithm](topics/data-mining/apriori.html) · [FP-Growth](topics/data-mining/fp-growth.html) · [Association Rules](topics/data-mining/association-rules.html) · [Clustering Overview](topics/data-mining/clustering.html) · [K-Means Clustering](topics/data-mining/kmeans.html) · [DBSCAN](topics/data-mining/dbscan.html) · [Hierarchical Clustering](topics/data-mining/hierarchical-clustering.html) · [Grid-Based Clustering](topics/data-mining/grid-clustering.html) · [Evaluating Clusters](topics/data-mining/cluster-evaluation.html) · [Outlier Detection](topics/data-mining/outlier-detection.html) · [Time Series Analysis](topics/data-mining/time-series.html) · [Information Retrieval](topics/data-mining/information-retrieval.html) |
|  | Decisions & Ethics | [Prescriptive Analytics & Linear Programming](topics/data-science/prescriptive-analytics.html) · [Data Ethics, Bias & Fairness Metrics](topics/data-science/data-ethics.html) |
|  | Big Data Engineering | [Hadoop Ecosystem](topics/data-engineering/hadoop.html) · [HDFS](topics/data-engineering/hdfs.html) · [MapReduce](topics/data-engineering/mapreduce.html) · [Apache Spark](topics/data-engineering/spark.html) · [Apache Kafka](topics/data-engineering/kafka.html) · [Data Warehousing](topics/data-engineering/data-warehousing.html) · [Data Cube Computation](topics/data-engineering/data-cube.html) |
|  | Big Data Analytics | [Big Data Analytics: The Vs, Scale & Analytics Types](topics/data-engineering/big-data-analytics-foundations.html) · [Columnar Storage: Encodings & Zone Maps](topics/data-engineering/columnar-storage.html) · [Graph Databases: Property Graphs & Cypher](topics/data-engineering/graph-databases.html) · [Scaling Machine Learning: Histograms, GOSS & All-Reduce](topics/data-engineering/scaling-ml-big-data.html) · [Spark ML Pipelines: Transformers & Estimators](topics/data-engineering/spark-mllib-pipelines.html) · [Search Engines: Solr, BM25, Filters & Facets](topics/data-engineering/search-engines-solr.html) · [Data Quality, Governance & Privacy Preprocessing](topics/data-engineering/data-quality-governance.html) |
| 🤖 Machine Learning | Supervised Learning | [Linear & Polynomial Regression](topics/machine-learning/regression.html) · [Logistic Regression](topics/machine-learning/logistic-regression.html) · [Classification & Evaluation](topics/machine-learning/classification.html) · [Decision Trees](topics/machine-learning/decision-trees.html) · [Random Forest](topics/machine-learning/random-forest.html) · [K-Nearest Neighbours](topics/machine-learning/knn.html) · [Support Vector Machines](topics/machine-learning/svm.html) · [Naive Bayes](topics/machine-learning/naive-bayes.html) · [Boosting: Gradient Boosting & AdaBoost](topics/machine-learning/gradient-boosting.html) |
|  | Learning Theory & Evaluation | [Bayes Decision Theory & the Bayes Optimal Classifier](topics/machine-learning/bayes-optimal.html) · [ML Experiments: Train/Test Splits & Cross-Validation](topics/machine-learning/cross-validation.html) · [Bias–Variance Trade-off & Regularisation](topics/machine-learning/bias-variance.html) · [Imbalanced Data: Metrics, Class Weights, SMOTE & Thresholds](topics/machine-learning/imbalanced-data.html) · [Explainable ML: Shapley Values & SHAP Plots](topics/machine-learning/shap-explainability.html) |
|  | Optimisation & Features | [Gradient Descent & Optimisers (SGD, Momentum, Adam)](topics/machine-learning/gradient-descent.html) · [Feature Engineering: Encoding, Imputation & Scaling](topics/machine-learning/feature-engineering.html) |
|  | Unsupervised Learning | [Curse of Dimensionality, MDS, FastMap & Random Projection](topics/machine-learning/dimensionality-reduction.html) |
|  | Deep Learning | [Neural Networks](topics/deep-learning/neural-networks.html) · [Backpropagation: Chain Rule, Messages & Vanishing Gradients](topics/deep-learning/backpropagation.html) · [Loss Functions, Overfitting & Regularisation](topics/deep-learning/regularisation.html) · [Training Deep Networks: Initialisation, BatchNorm & Tuning](topics/deep-learning/deep-training.html) · [Convolutional Neural Networks](topics/deep-learning/cnn.html) · [CNN Architectures: AlexNet, VGG, Inception, ResNet & Transfer Learning](topics/deep-learning/cnn-architectures.html) · [Object Detection: IoU, NMS, Anchors & mAP](topics/deep-learning/object-detection.html) · [RNNs, LSTMs & GRUs: Sequences, Gates & Attention](topics/deep-learning/rnn-lstm.html) · [Transformers & Self-Attention](topics/deep-learning/transformers.html) · [Perceptron & LMS (Delta Rule)](topics/deep-learning/perceptron-lms.html) · [Autoencoders & Choosing a Deep Architecture](topics/deep-learning/autoencoders.html) · [Generative Adversarial Networks](topics/deep-learning/gans.html) |
|  | Learning Paradigms & Transfer | [Transfer Learning: Fine-Tuning, Domain Adaptation & Zero-Shot](topics/machine-learning/transfer-learning.html) · [Learning Paradigms: Semi-, Self-Supervised, Active, Meta & Federated](topics/machine-learning/learning-paradigms.html) |
|  | ML in Production | [Concept Drift Detection: DDM, ADWIN, CUSUM, Page–Hinkley & PSI](topics/ai-engineering/concept-drift.html) · [MLOps: Pipelines, Feature Stores & Safe Deployment](topics/ai-engineering/mlops.html) |
| 🧠 Artificial Intelligence | Search, Planning & Decisions | [Search Algorithms (BFS, UCS, A*)](topics/artificial-intelligence/search-algorithms.html) · [Automated Planning (STRIPS & PDDL)](topics/artificial-intelligence/ai-planning.html) · [MDPs & Value Iteration](topics/artificial-intelligence/mdp-value-iteration.html) |
|  | Language & LLM Systems | [Embeddings & Vector Search](topics/ai-engineering/embeddings.html) · [Retrieval-Augmented Generation](topics/ai-engineering/rag.html) · [LLM Fundamentals: Tokens, Sampling, LoRA, MoE & KV Cache](topics/ai-engineering/llm-fundamentals.html) |
|  | Natural Language Processing | [NLP Foundations: Tokens, Zipf & Morphology](topics/artificial-intelligence/nlp-foundations.html) · [Edit Distance & Spelling Correction](topics/artificial-intelligence/edit-distance-spelling.html) · [N-gram Language Models](topics/artificial-intelligence/ngram-language-models.html) · [POS Tagging with HMMs & Viterbi](topics/artificial-intelligence/pos-tagging-hmm.html) · [Grammars & Parsing Natural Language](topics/artificial-intelligence/nl-grammar-parsing.html) · [PCFGs & Dependency Parsing](topics/artificial-intelligence/pcfg-dependency-parsing.html) · [Vector Semantics: PPMI, tf-idf & word2vec](topics/artificial-intelligence/vector-semantics.html) · [Contextual Embeddings, BPE & BERT](topics/artificial-intelligence/contextual-embeddings.html) · [Word Sense Disambiguation](topics/artificial-intelligence/word-sense-disambiguation.html) · [Text Classification & Sentiment](topics/artificial-intelligence/text-classification.html) · [Machine Translation & BLEU](topics/artificial-intelligence/machine-translation.html) · [Information Extraction & NLP Applications](topics/artificial-intelligence/information-extraction.html) |
|  | Fuzzy Logic & Soft Computing | [Fuzzy Sets: Membership Functions, α-Cuts & Hedges](topics/artificial-intelligence/fuzzy-sets-membership.html) · [Fuzzy Set Operations: Complement, t-Norms & s-Norms](topics/artificial-intelligence/fuzzy-set-operations.html) · [Fuzzy Relations: Max-Min Composition, Closure & Inference](topics/artificial-intelligence/fuzzy-relations-composition.html) · [Fuzzy C-Means Clustering: Centres, Memberships & the Fuzzifier](topics/artificial-intelligence/fuzzy-c-means.html) · [Mamdani Fuzzy Inference: Rules, Aggregation & Centroid](topics/artificial-intelligence/mamdani-fuzzy-inference.html) |
| 🖥️ Computer Systems | Digital Logic | [Combinational Logic & K-Maps](topics/computer-systems/combinational-logic.html) · [Binary Adders & 2’s Complement](topics/computer-systems/binary-adders.html) · [Latches, Flip-Flops & Counters](topics/computer-systems/sequential-logic.html) · [Build a 4-bit Nanoprocessor](topics/computer-systems/nanoprocessor.html) |
|  | Computer Architecture | [RISC-V Instruction Set & Addressing](topics/computer-systems/risc-v-isa.html) · [Pipelining & Hazards](topics/computer-systems/pipelining.html) · [Branch Prediction (2-bit & gshare)](topics/computer-systems/branch-prediction.html) · [Cache Memory](topics/computer-systems/cache-memory.html) · [CPU Performance & Benchmarking](topics/computer-systems/cpu-performance.html) |
|  | Operating Systems | [CPU Scheduling](topics/computer-systems/cpu-scheduling.html) · [Process Synchronisation & Semaphores](topics/computer-systems/process-synchronization.html) · [Deadlocks & the Banker’s Algorithm](topics/computer-systems/deadlocks.html) · [Virtual Memory & Page Replacement](topics/computer-systems/virtual-memory.html) |
|  | Parallel & Concurrent Programming | [Speedup Laws: Amdahl, Gustafson & Efficiency](topics/computer-systems/parallel-speedup.html) · [Mutual Exclusion: Dekker, Peterson & Bakery](topics/computer-systems/mutual-exclusion-algorithms.html) · [Shared Memory: Pthreads & OpenMP](topics/computer-systems/pthreads-openmp.html) · [Monitors & Condition Variables](topics/computer-systems/monitors-condition-variables.html) · [GPU Programming with CUDA](topics/computer-systems/gpu-cuda.html) · [MPI: Message Passing & Collectives](topics/computer-systems/mpi-message-passing.html) · [Concurrent Data Structures: CAS & Lock-Free Queues](topics/computer-systems/concurrent-data-structures.html) · [Parallel Design Patterns: PCAM, Pipelines & Load Balancing](topics/computer-systems/parallel-design-patterns.html) |
|  | Embedded Systems & IoT | [IoT Architecture: Edge, Fog & Cloud](topics/iot/iot-architecture.html) · [GPIO, Pull-ups & Switch Debouncing](topics/iot/gpio-debouncing.html) · [Timers, Interrupts & PWM](topics/iot/timers-pwm.html) · [Analog-to-Digital Conversion (ADC)](topics/iot/adc-conversion.html) · [Serial Buses: UART, I²C, SPI & CAN](topics/iot/serial-buses.html) · [MQTT: Publish/Subscribe for IoT](topics/iot/mqtt.html) · [Sensors: Characteristics, Calibration & Reliability](topics/iot/sensors-reliability.html) · [Low-Power Design & Battery Life](topics/iot/iot-power.html) |
|  | Computer Networks | [OSI & TCP/IP Layers: Encapsulation and Devices End to End](topics/computer-systems/osi-layers-encapsulation.html) · [Framing & Error Detection: Stuffing, Parity and CRC](topics/computer-systems/framing-crc.html) · [ARQ & Sliding Windows: Stop-and-Wait, Go-Back-N, Selective Repeat](topics/computer-systems/arq-sliding-window.html) · [CSMA/CD, Switched Ethernet & VLANs](topics/computer-systems/csma-cd-ethernet.html) · [IPv4 Subnetting: CIDR, VLSM and Address Plans](topics/computer-systems/ipv4-subnetting-cidr.html) · [IPv6: Notation, Header Efficiency, /48 Plans & EUI-64](topics/computer-systems/ipv6-addressing.html) · [Interior Routing: RIP Distance Vector & OSPF Link State](topics/computer-systems/routing-rip-ospf.html) · [BGP Inter-AS Routing: Policy, AS Paths & MPLS](topics/computer-systems/bgp-inter-as-routing.html) · [TCP Congestion Control: Slow Start, Reno, RTO, Nagle & Silly Window](topics/computer-systems/tcp-congestion-control.html) · [Network Management & Wireless Choice: FCAPS, SNMP, BLE vs Zigbee](topics/computer-systems/network-management-wireless.html) |
|  | Distributed Systems | [Distributed Systems: Goals, Transparency & Fallacies](topics/computer-systems/ds-foundations.html) · [Communication: RPC, Invocation Semantics & Gossip](topics/computer-systems/rpc-gossip.html) · [Clock Synchronisation: NTP, Cristian & Berkeley](topics/computer-systems/clock-synchronization.html) · [Logical Time: Lamport & Vector Clocks](topics/computer-systems/logical-clocks.html) · [Distributed Mutual Exclusion & Leader Election](topics/computer-systems/election-distributed-mutex.html) · [CAP Theorem, Consistency & Quorums](topics/computer-systems/cap-quorums.html) · [Peer-to-Peer Systems: Flooding, BitTorrent & Chord](topics/computer-systems/p2p-dht.html) · [Naming, DNS & Content Delivery Networks](topics/computer-systems/naming-dns-cdn.html) · [Distributed Transactions & Two-Phase Commit](topics/computer-systems/distributed-commit.html) · [Distributed File Systems: NFS & GFS](topics/computer-systems/distributed-file-systems.html) |
| 🔤 Programming Languages & Compilers | Scanning & Parsing | [Lexical Analysis: Regex → NFA → DFA → Scanner](topics/languages-compilers/lexical-analysis.html) · [Regular Grammars & Scanners: Table-Driven vs Hard-Coded](topics/languages-compilers/regular-grammars-scanners.html) · [Grammars, Derivations, Parse Trees & Ambiguity](topics/languages-compilers/cfg-derivations.html) · [LL(1) Parsing: FIRST, FOLLOW & Parse Tables](topics/languages-compilers/ll1-parsing.html) · [Recursive-Descent Parsing](topics/languages-compilers/recursive-descent.html) |
|  | Syntax Trees & Semantics | [Building Abstract Syntax Trees (Stack of Trees)](topics/languages-compilers/ast-construction.html) · [Attribute Grammars & Evaluation Order](topics/languages-compilers/attribute-grammars.html) · [Constraint Analysis: Declaration Tables & Type Checks](topics/languages-compilers/constraint-analysis.html) |
|  | Code Generation & Optimisation | [Stack Machine Code Generation: Expressions, Loops & Backpatching](topics/languages-compilers/stack-machine-codegen.html) · [Tiny Code Generation with Attribute Grammars: code, next & top](topics/languages-compilers/tiny-attribute-codegen.html) · [Safe Compiler Optimisations: Aliasing, Side Effects & Local Passes](topics/languages-compilers/safe-compiler-optimisations.html) |
|  | Functional Language Implementation | [RPAL: Syntax Trees & Standardization](topics/languages-compilers/rpal-standardization.html) · [The CSE Machine: Control, Stack, Environments](topics/languages-compilers/cse-machine.html) |
|  | Python Internals | [Python Names, Objects & Memory](topics/python/python-memory.html) · [Python Iterators & Generators](topics/python/python-generators.html) |
| 🗄️ Databases | Database Design | [ER Modelling & Relational Mapping](topics/sql/er-modeling.html) · [Functional Dependencies & Normalisation](topics/sql/normalization.html) |
|  | Querying, Indexing & Transactions | [SQL Joins](topics/sql/sql-joins.html) · [Database Indexing (B+ Trees)](topics/sql/database-indexing.html) · [Transactions, Serializability & 2PL](topics/sql/transactions.html) |
|  | NoSQL & Distributed Data | [NoSQL Databases](topics/sql/nosql-databases.html) |
| 🛠️ Software Engineering & Web | Requirements & Design | [Requirements Engineering](topics/software-engineering/requirements-engineering.html) · [System Modelling with UML](topics/software-engineering/uml-modeling.html) · [Software Architecture & Patterns](topics/software-engineering/software-architecture.html) |
|  | Human–Computer Interaction | [The Human: Memory, Perception & Error](topics/software-engineering/human-cognition.html) · [Fitts’ Law & the Keystroke-Level Model](topics/software-engineering/fitts-law-klm.html) · [Interaction Models: Norman & the Gulfs](topics/software-engineering/interaction-models.html) · [Usability Principles & Heuristics](topics/software-engineering/usability-heuristics.html) · [Evaluating Usability](topics/software-engineering/usability-evaluation.html) · [Universal Design & User Support](topics/software-engineering/universal-design.html) |
|  | Testing & Quality | [Software Testing: Design, Coverage & Mutation](topics/software-engineering/software-testing.html) |
|  | Quality Engineering | [Why We Test: Faults, Errors, Failures & RIPR](topics/software-engineering/testing-foundations-ripr.html) · [Test Automation & TDD: Test Cases, Fixtures & CI](topics/software-engineering/test-automation-tdd.html) · [Coverage Criteria: Test Requirements & Subsumption](topics/software-engineering/coverage-criteria-subsumption.html) · [Graph Coverage: Edge Pairs, Prime Paths & Touring](topics/software-engineering/graph-coverage-prime-paths.html) · [Data-Flow Coverage: du-Paths, All-Defs & All-Uses](topics/software-engineering/data-flow-coverage.html) · [Design & Specification Coverage: Coupling, FSMs & Use Cases](topics/software-engineering/design-spec-coverage.html) · [Syntax-Based & Mutation Testing: Grammars, Mutants & Score](topics/software-engineering/mutation-syntax-testing.html) |
|  | Process & DevOps | [SDLC: Waterfall vs Agile/Scrum](topics/software-engineering/sdlc.html) · [Git Internals & Branching](topics/software-engineering/git.html) · [DevOps & CI/CD Pipelines](topics/software-engineering/devops-cicd.html) |
|  | Project Management | [Software Cost Estimation: FP, COCOMO & Experts](topics/software-engineering/cost-estimation.html) · [Project Scheduling, Risk & People](topics/software-engineering/project-scheduling.html) |
|  | Web & Deployment | [How a Web Request Works](topics/web-tech-stack/http-lifecycle.html) · [Containers & Docker](topics/web-tech-stack/docker.html) |
|  | Front-end with React | [React Rendering & Reconciliation](topics/react/react-rendering.html) · [React State & Hooks](topics/react/react-hooks.html) |
| 💼 Management & Professional | Economics | [Economic Foundations: PPF, Opportunity Cost & Economic Profit](topics/humanities-management/economic-foundations.html) · [Demand, Supply, Elasticity & Welfare](topics/humanities-management/demand-supply.html) · [Production & Cost Curves: MC, ATC, Break-even & Scale](topics/humanities-management/production-costs.html) · [Market Structures: Competition, Monopoly & Oligopoly](topics/humanities-management/market-structures.html) |
|  | Accounting & Finance | [Financial Statements: Double Entry, Adjustments & the Balance Sheet](topics/humanities-management/financial-statements.html) · [Cash Flow Statements & Ratio Analysis](topics/humanities-management/cash-flow-ratios.html) · [Costing & CVP: Overheads, ABC, Break-even & Margin of Safety](topics/humanities-management/cvp-costing.html) |
|  | Sustainability & Sport Management | [Sustainable Sport Events: Footprints, MACC & Lock-in](topics/humanities-management/sustainable-events.html) · [Strategic Planning: SWOT, Decisions & Volunteers](topics/humanities-management/strategic-planning.html) |
|  | Engineer & Society | [Values, Morals, Ethics & Law](topics/humanities-management/ethics-foundations.html) · [Ethical Theories: Consequences, Duties, Virtue & Kant](topics/humanities-management/ethical-theories.html) · [Ethical Decision-Making: the Four-Step Process](topics/humanities-management/ethical-decision-making.html) · [Codes of Ethics: IESL, NSPE, ACM/IEEE & IFIP](topics/humanities-management/codes-of-ethics.html) · [The Engineering Profession: Bodies, Accords & Chartership](topics/humanities-management/engineering-profession.html) · [Conflict of Interest, Natural Justice & the Workplace](topics/humanities-management/workplace-justice.html) |
|  | Organisational Behaviour | [Organisational Behaviour: Foundations, Levels & the Iceberg](topics/humanities-management/org-behaviour-foundations.html) · [Job Attitudes: Satisfaction, Commitment, Engagement & EVLN](topics/humanities-management/job-attitudes.html) · [Personality & Values at Work: Big Five, Dark Triad & Fit](topics/humanities-management/personality-values-work.html) · [Emotions & Moods at Work: Affective Events & Emotional Labour](topics/humanities-management/emotions-moods-work.html) · [Perception, Attribution & Decision Biases](topics/humanities-management/perception-attribution.html) · [Group Behaviour: Stages, Norms, Loafing & Groupthink](topics/humanities-management/group-behaviour.html) · [Work Teams: Types, Effectiveness & Team Players](topics/humanities-management/work-teams.html) |
|  | Human Resource Management | [Human Resource Management: Objectives, Practices & HR Roles](topics/humanities-management/hrm-foundations.html) · [HR Planning & Job Design: Demand, Markov & Job Characteristics](topics/humanities-management/hr-planning-job-design.html) · [Recruitment & Selection: Yield Pyramid & Weighted Scoring](topics/humanities-management/recruitment-selection.html) · [Performance Management: Appraisal, Rater Errors & 360°](topics/humanities-management/performance-management.html) · [Training & Development: ADDIE, Kirkpatrick & Training ROI](topics/humanities-management/hr-development-training.html) · [Reward Management: Total Reward, Allocation & Equity Theory](topics/humanities-management/reward-management.html) · [Workplace Health & Safety: Risk Matrix, Controls & LTIFR](topics/humanities-management/workplace-health-safety.html) · [Industrial Relations: Disputes, Settlement & Trade Unions](topics/humanities-management/industrial-relations-disputes.html) · [Employment Law: Hours, EPF, ETF & Gratuity](topics/humanities-management/employment-law-epf-etf.html) |
|  | Research & Report Writing | [Reading Research Papers: Three Passes & the Five Cs](topics/humanities-management/reading-research-papers.html) · [Literature Synthesis, Meta-Analysis & Research Gaps](topics/humanities-management/literature-synthesis.html) · [Formulating a Research Problem](topics/humanities-management/research-problem-formulation.html) · [Writing a Research Proposal](topics/humanities-management/research-proposal.html) · [Research Methodology: Methods & Survey Design](topics/humanities-management/research-methodology.html) · [Evaluating Research: Metrics, Experiments & Statistics](topics/humanities-management/research-evaluation.html) · [Writing a Research Paper](topics/humanities-management/research-paper-writing.html) · [Citations, Referencing & LaTeX](topics/humanities-management/citations-referencing.html) |
| 🔭 Natural & Behavioural Sciences | Astronomy & Cosmology | [The Solar System: Scale, Kepler & the Nebular Hypothesis](topics/sciences/solar-system.html) · [Measuring Stars: Parallax, Magnitudes & the H-R Diagram](topics/sciences/measuring-stars.html) · [The Sun: Fusion, Structure & the Solar Cycle](topics/sciences/the-sun.html) · [The Milky Way: Structure, Spiral Arms & Dark Matter](topics/sciences/milky-way.html) · [Galaxies, the Distance Ladder & Hubble’s Law](topics/sciences/galaxies-distance-ladder.html) · [Cosmology & Life: Big Bang, Relativity & the Drake Equation](topics/sciences/cosmology-life.html) |
|  | Psychology | [Psychology Foundations: Goals, Methods & History](topics/sciences/psychology-foundations.html) · [Approaches in Psychology: Psychodynamic to Humanistic](topics/sciences/psychology-approaches.html) · [Personality: Types, Traits, the Big Five & Erikson](topics/sciences/personality-development.html) · [Emotional Intelligence: Awareness & Management](topics/sciences/emotional-intelligence.html) · [Stress & Stress Management](topics/sciences/stress-management.html) · [Attitudes, Persuasion & Decision Making](topics/sciences/attitudes-decision-making.html) · [Relationships, Self-Evaluation & Life Skills](topics/sciences/relationships-self-evaluation.html) |
<!-- topics:end -->

## Screenshots

| Logistic regression | Transformers (self-attention) |
|---|---|
| <img src="assets/demo/logistic-regression-sim.png" alt="Logistic regression: decision boundary heat-map and sigmoid with log-loss bars" width="420"> | <img src="assets/demo/transformers-sim.png" alt="Self-attention heat map with query, key and value computations" width="420"> |
| **Decision trees (ID3 + CART depth)** | **SQL joins (nested loop + hash join)** |
| <img src="assets/demo/decision-trees-sim.png" alt="ID3 decision tree growing with information gain table" width="420"> | <img src="assets/demo/sql-joins-sim.png" alt="Row-by-row join execution with NULL padding" width="420"> |
| **K-Means** | **DBSCAN** |
| <img src="assets/demo/kmeans-sim.png" alt="K-Means assignment and update with elbow chart" width="420"> | <img src="assets/demo/dbscan-sim.png" alt="DBSCAN core, border and noise points with k-distance graph" width="420"> |

## Run it locally

There’s no build step and no dependencies.

```bash
git clone https://github.com/ThevinduFernando2003/visualcs.git
cd visualcs
# then simply double-click index.html (works over file://)
```

Everything works offline: no `fetch()`, no CDN, no fonts to download, no tracking.

## Learning paths

- **Big Data:** Hadoop → HDFS → MapReduce → Spark → Kafka
- **Machine Learning:** Regression → Logistic Regression → Decision Trees → Random Forest → Neural Networks
- **Data Mining:** KDD → Apriori → Association Rules → Clustering → K-Means → DBSCAN → Hierarchical
- **Into deep learning:** Logistic Regression → Neural Networks → CNNs → Transformers
- **LLM apps:** Transformers → Embeddings → RAG
- **Full-stack web:** How a request works → React rendering → React hooks → Docker
- **Graph theory:** Graph representations → Euler circuits → Hamiltonian cycles & TSP → Graph colouring → Shortest paths → Minimum spanning trees → Rooted trees & BSTs
- **Classical AI:** Search algorithms → Automated planning → MDPs & value iteration
- **Computer systems:** Logic → Adders → Flip-flops → Nanoprocessor → RISC-V → Pipelining → Caches → Scheduling → Virtual memory

## How it’s built

```
index.html, dashboard.html, concept-map.html, code-lab.html, glossary.html, mock-exam.html, cheatsheets.html, about.html, 404.html
css/   style.css · components.css · animations.css · print.css
js/    registry.js (single source of truth) · core.js · navigation.js · search.js · i18n.js
       stepper.js (timeline + SVG flow engine) · plot.js (canvas kit) · algos.js · quiz.js · topic.js
       codelab.js (lexer + parsers) · codelab-graphs.js (CFG, dominators, data flow, TAC) · codelab-draw.js (graph and tree layout) · codelab-views.js · code-lab.js
       content/<topic>.js (sections A–M as data) · viz/<topic>.js (the simulation)
topics/<category>/<topic>.html (generated shells with SEO + Open Graph + JSON-LD)
tools/ build-pages · check-topics · check-links · verify-math · smoke-test (headless Chrome) · make-og
```

Quality checks run in CI on every pull request:

```bash
node tools/check-topics.js   # every topic has sections A–M, ≥10 quiz questions, a simulation
node tools/check-links.js    # every local link and asset resolves
node tools/verify-math.js    # worked-example numbers re-derived independently
node tools/smoke-test.js     # loads every page in headless Chrome, steps every simulation frame, fails on any JS error
```

## Contributing

Everyone is welcome to collaborate on this project: students, teaching assistants, lecturers and anyone who enjoys explaining things visually. To contribute:

1. **Fork** this repository and create a branch (`git checkout -b improve-dijkstra`).
2. Make your change and run `node tools/check-topics.js` and `node tools/check-links.js`.
3. **Open a pull request** describing what you changed. Every PR runs CI automatically, and reviews are friendly.

Not sure where to start? [Open an issue](https://github.com/ThevinduFernando2003/visualcs/issues) to suggest a topic or ask a question. Good first contributions:

- 🐞 **Report a content error.** Name the topic and section letter.
- 🌏 **Improve Sinhala/Tamil translations** in `js/i18n.js`.
- ❓ **Add quiz questions or exam answers.** They’re plain data in `js/content/<topic>.js`.
- 🧩 **Add a new topic** in 5 steps; see [CONTRIBUTING.md](CONTRIBUTING.md) and [`topics/_TEMPLATE.html`](topics/_TEMPLATE.html).

See the [ROADMAP](ROADMAP.md) for planned topics (gradient boosting, Kafka Streams/Flink, OS scheduling, TCP/IP, data structures…).

## Author

Created by **Thevindu Fernando** ([@ThevinduFernando2003](https://github.com/ThevinduFernando2003)), with contributions from the community.

## License & citation

- Code is licensed under the **MIT License** ([LICENSE](LICENSE)).
- Educational text, diagrams and quizzes are licensed under **CC BY-SA 4.0** ([LICENSE-CONTENT](LICENSE-CONTENT)).
- To cite VisualCS in coursework or teaching material, see [CITATION.cff](CITATION.cff).
