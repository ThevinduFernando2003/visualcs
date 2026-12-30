# Roadmap

VisualCS now has **408 topics** across 12 subjects, each with all 13 sections (A–M). Every topic meets the same bar: a real-mechanism simulation, a computed worked example checked by `tools/verify-math.js`, exam answers and a quiz of at least 10 questions.

Want to help? Pick an item, open an issue with the **New topic** template, and see [CONTRIBUTING.md](CONTRIBUTING.md).

## Topics from the original plan

All of these are now on the site. Each line names the topic or topics that cover it.

### Data engineering & streaming
- [x] Kafka Streams & Apache Flink (windows, watermarks, state): *Stream Processing: Windows, Watermarks & Exactly-Once*
- [x] Spark Structured Streaming (micro-batches, checkpoints, exactly-once sinks): *Stream Processing*
- [x] Data lakes, lakehouses & table formats (Delta, Iceberg): *Lakehouses & Table Formats*
- [x] ETL vs ELT with dbt: *ETL vs ELT with dbt*

### Machine learning
- [x] Principal Component Analysis (eigenvectors, explained variance): *SVD & Principal Component Analysis*
- [x] Gradient boosting & XGBoost: *Boosting: Gradient Boosting & AdaBoost*
- [x] Bias–variance & cross-validation: *Bias–Variance Trade-off & Regularisation*, *ML Experiments: Train/Test Splits & Cross-Validation*
- [x] Recommender systems (collaborative filtering, matrix factorisation): *Collaborative Filtering*, *Matrix Factorisation & Evaluating Recommenders*

### Deep learning & AI engineering
- [x] Backpropagation deep dive & optimisers (SGD, momentum, Adam): *Backpropagation*, *Gradient Descent & Optimisers*
- [x] RNNs & LSTMs: *RNNs, LSTMs & GRUs*
- [x] Fine-tuning vs prompting vs RAG; LoRA: *Prompting vs RAG vs Fine-Tuning & LoRA*
- [x] AI agents & tool calling: *AI Agents & Tool Calling*

### Computer science fundamentals
- [x] Data structures & algorithms (sorting, hashing, trees, graphs, Big-O): *Asymptotic Analysis*, *Comparison Sorting*, *Counting, Radix & Bucket Sort*, *Hash Tables*, the tree and graph topics
- [x] Operating systems (CPU scheduling, processes & threads, paging): *CPU Scheduling*, *Process Synchronisation & Semaphores*, *Deadlocks & the Banker’s Algorithm*, *Virtual Memory & Page Replacement*
- [x] Computer networks (TCP/IP layers, routing, congestion control): *OSI & TCP/IP Layers*, *Interior Routing: RIP & OSPF*, *BGP Inter-AS Routing*, *TCP Congestion Control*
- [x] Database transactions (ACID, isolation levels, locking, MVCC): *Transactions, Serializability & 2PL*
- [x] Normalisation (1NF → BCNF): *Functional Dependencies & Normalisation*

### Software engineering
- [x] Testing pyramid & TDD: *Test Automation & TDD*, *Software Testing: Design, Coverage & Mutation*
- [x] CI/CD pipelines: *DevOps & CI/CD Pipelines*
- [x] Design patterns (Observer, Strategy, Factory…): *SOLID Principles*, *Design Patterns: Creational & Structural*, *Design Patterns: Behavioural*

## Next topics

Ideas for the next round. Suggestions are welcome.

- [x] Vector databases at scale (HNSW, IVF-PQ, recall versus latency): *Vector Indexes at Scale: HNSW, IVF & Product Quantisation*
- [x] LLM evaluation (golden sets, LLM-as-judge, regression testing): *Evaluating LLM Applications*
- [x] Change data capture (log-based CDC, outbox pattern): *Change Data Capture & the Outbox Pattern*
- [x] Probabilistic data structures for streams (Count-Min sketch, HyperLogLog): *Stream Sketches: Count-Min & HyperLogLog*

## Coverage gaps

Checked against the topic lists of widely used DSA, computer-science and web tutorials (December 2026). Built module by module, in this order.

- [x] Core data structures: linked lists; stacks, queues and deques; binary heaps and priority queues; union–find
- [x] Graph algorithms: BFS and DFS; topological sort; strongly connected components, bridges and articulation points
- [x] Algorithm techniques: binary search; two pointers, sliding windows and prefix sums; backtracking; greedy algorithms and Huffman coding; bit manipulation; string matching (KMP, Rabin–Karp, Z); number-theory algorithms; Fenwick trees and sparse tables; computational geometry → *Algorithm Techniques* area (9 topics)
- [x] Security: symmetric encryption and modes; public-key cryptography; hashing, MACs and password storage; TLS and certificates; web application attacks; authentication and OAuth; network security → new Security & Cryptography subject: symmetric-encryption, public-key-cryptography, hashing-macs-passwords, tls-certificates, web-application-security, authentication-oauth, network-security
- [x] System design: caching; load balancing and consistent hashing; message queues; rate limiting and backpressure; API design; replication and sharding; consensus with Raft
- [x] Web fundamentals: HTML and the DOM; CSS layout; the JavaScript event loop; HTTP in depth
- [x] Databases: SQL fundamentals and window functions; relational algebra and query optimisation; isolation levels and MVCC; LSM trees and compaction
- [x] Operating systems: processes and threads; disk scheduling; file systems
- [x] Networks: TCP and UDP; DHCP, ARP and NAT
- [x] AI: adversarial search; reinforcement learning; local search and genetic algorithms; constraint satisfaction; Bayesian networks; Gaussian mixtures and EM
- [x] Programming: object-oriented programming; memory, pointers and garbage collection; regular expressions; the Linux shell; NumPy and pandas vectorisation; Kubernetes → new *Programming Foundations* area plus linux-shell (Operating Systems), numpy-pandas-vectorisation (Python) and kubernetes (Web & Deployment)

## Platform

- [ ] Full Sinhala and Tamil translations of topic content (currently UI, headings and core glossary)
- [ ] Spaced-repetition review mode built from quiz history
- [ ] Downloadable offline bundle (single ZIP) per category
- [ ] Recorded GIF walkthroughs for the README
- [ ] More mock-exam formats (past-paper style)
- [x] Teacher mode: share a set of topics and quiz questions as a link

## Quality

- [ ] Automated accessibility audit in CI
- [ ] Visual regression screenshots per topic in CI
- [x] `tools/verify-math.js` recomputes the numbers in each topic’s worked example, more than 1 270 checks
