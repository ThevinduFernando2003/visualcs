<div align="center">

# VisualCS

### See how Kafka, Spark, K-Means, Transformers, SQL joins & React *actually* work

**An interactive visual textbook and exam-prep library for computer science. Free, open source, no install, works offline.**

[**▶ Open the live site**](https://thevindufernando2003.github.io/visualcs/) · [Concept map](https://thevindufernando2003.github.io/visualcs/concept-map.html) · [Mock exam](https://thevindufernando2003.github.io/visualcs/mock-exam.html) · [Cheat sheets](https://thevindufernando2003.github.io/visualcs/cheatsheets.html)

[![CI](https://github.com/ThevinduFernando2003/visualcs/actions/workflows/ci.yml/badge.svg)](https://github.com/ThevinduFernando2003/visualcs/actions/workflows/ci.yml)
[![Pages](https://github.com/ThevinduFernando2003/visualcs/actions/workflows/pages.yml/badge.svg)](https://thevindufernando2003.github.io/visualcs/)
![Topics](https://img.shields.io/badge/topics-65-6366f1)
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
| 🧠 **65 topics, 15 categories** | Data engineering, data mining, ML, deep learning, AI engineering, SQL, software engineering, web, React, Python, computer systems, maths, algorithms, AI, management |
| ▶️ **Real simulations** | Kafka uses Kafka’s actual murmur2 partitioner; MapReduce uses Hadoop’s `HashPartitioner`; the SVM is solved with SMO; the B+ tree really splits |
| 🧩 **13 sections per topic (A–M)** | Overview, analogy, architecture, simulation, mechanism, terminology, worked example, comparisons, pros/cons, exam prep, quiz, explain-it-back, cheat sheet |
| 📝 **Exam suite** | 2-, 5- and 10-mark questions with model answers, marking schemes, keywords and numerical problems |
| ✅ **684 quiz questions** | MCQ, true/false, fill-in, numerical, arrange-the-steps, match, scenarios |
| 🗺️ **Concept map & learning paths** | See how Kafka → Spark → warehousing connect, or regression → neural networks → transformers |
| 📊 **Dashboard** | Progress, quiz scores, weak topics, bookmarks, streak, revision checklist, JSON export/import (all stored locally) |
| 🧪 **Mock exams** | Timed mixed-topic papers with auto-marking and model answers |
| 🌏 **Sinhala & Tamil** | Interface, section headings and core glossary terms, always shown alongside the English term |
| ♿ **Accessible** | Keyboard controls (Space, ←, →, R), shapes as well as colours, reduced-motion support, ARIA live narration |
| 🖨️ **Print-ready** | Any topic prints as clean revision notes |

## Topics

<!-- topics:start -->
| Category | Topics |
|---|---|
| 🛢️ Data Engineering & Big Data | [Apache Kafka](topics/data-engineering/kafka.html) · [Hadoop Ecosystem](topics/data-engineering/hadoop.html) · [HDFS](topics/data-engineering/hdfs.html) · [MapReduce](topics/data-engineering/mapreduce.html) · [Apache Spark](topics/data-engineering/spark.html) · [Data Warehousing](topics/data-engineering/data-warehousing.html) |
| ⛏️ Data Mining | [Data Mining & KDD](topics/data-mining/data-mining.html) · [Clustering Overview](topics/data-mining/clustering.html) · [K-Means Clustering](topics/data-mining/kmeans.html) · [DBSCAN](topics/data-mining/dbscan.html) · [Hierarchical Clustering](topics/data-mining/hierarchical-clustering.html) · [Apriori Algorithm](topics/data-mining/apriori.html) · [Association Rules](topics/data-mining/association-rules.html) · [Time Series Analysis](topics/data-mining/time-series.html) |
| 📈 Machine Learning | [Linear & Polynomial Regression](topics/machine-learning/regression.html) · [Logistic Regression](topics/machine-learning/logistic-regression.html) · [Classification & Evaluation](topics/machine-learning/classification.html) · [Decision Trees](topics/machine-learning/decision-trees.html) · [Random Forest](topics/machine-learning/random-forest.html) · [K-Nearest Neighbours](topics/machine-learning/knn.html) · [Support Vector Machines](topics/machine-learning/svm.html) · [Naive Bayes](topics/machine-learning/naive-bayes.html) |
| 🧠 Deep Learning | [Neural Networks](topics/deep-learning/neural-networks.html) · [Convolutional Neural Networks](topics/deep-learning/cnn.html) · [Transformers & Self-Attention](topics/deep-learning/transformers.html) |
| 🤖 AI Engineering | [Embeddings & Vector Search](topics/ai-engineering/embeddings.html) · [Retrieval-Augmented Generation](topics/ai-engineering/rag.html) |
| 🗄️ SQL & Databases | [SQL Joins](topics/sql/sql-joins.html) · [Database Indexing (B+ Trees)](topics/sql/database-indexing.html) · [ER Modelling & Relational Mapping](topics/sql/er-modeling.html) · [Functional Dependencies & Normalisation](topics/sql/normalization.html) · [Transactions, Serializability & 2PL](topics/sql/transactions.html) |
| 🛠️ Software Engineering | [Git Internals & Branching](topics/software-engineering/git.html) · [SDLC: Waterfall vs Agile/Scrum](topics/software-engineering/sdlc.html) |
| 🌐 Web & Tech Stack | [How a Web Request Works](topics/web-tech-stack/http-lifecycle.html) · [Containers & Docker](topics/web-tech-stack/docker.html) |
| ⚛️ React | [React Rendering & Reconciliation](topics/react/react-rendering.html) · [React State & Hooks](topics/react/react-hooks.html) |
| 🐍 Python | [Python Names, Objects & Memory](topics/python/python-memory.html) · [Python Iterators & Generators](topics/python/python-generators.html) |
| 🖥️ Computer Systems | [Combinational Logic & K-Maps](topics/computer-systems/combinational-logic.html) · [Binary Adders & 2’s Complement](topics/computer-systems/binary-adders.html) · [Latches, Flip-Flops & Counters](topics/computer-systems/sequential-logic.html) · [Build a 4-bit Nanoprocessor](topics/computer-systems/nanoprocessor.html) · [RISC-V Instruction Set & Addressing](topics/computer-systems/risc-v-isa.html) · [Pipelining & Hazards](topics/computer-systems/pipelining.html) · [Branch Prediction (2-bit & gshare)](topics/computer-systems/branch-prediction.html) · [Cache Memory](topics/computer-systems/cache-memory.html) · [CPU Performance & Benchmarking](topics/computer-systems/cpu-performance.html) · [CPU Scheduling](topics/computer-systems/cpu-scheduling.html) · [Process Synchronisation & Semaphores](topics/computer-systems/process-synchronization.html) · [Deadlocks & the Banker’s Algorithm](topics/computer-systems/deadlocks.html) · [Virtual Memory & Page Replacement](topics/computer-systems/virtual-memory.html) |
| ∑ Mathematics & Statistics | [Hypothesis Testing (z, t, χ², F)](topics/mathematics/hypothesis-testing.html) · [Laplace Transform & ODEs](topics/mathematics/laplace-transform.html) |
| 🧩 Algorithms & Theory | [Graphs: Matrices, Walks & Isomorphism](topics/algorithms-theory/graph-representations.html) · [Euler Circuits & the Chinese Postman](topics/algorithms-theory/euler-paths.html) · [Hamiltonian Cycles & the Travelling Salesman](topics/algorithms-theory/hamiltonian-tsp.html) · [Graph Colouring & Chromatic Polynomials](topics/algorithms-theory/graph-coloring.html) · [Shortest Paths: Dijkstra & Bellman–Ford](topics/algorithms-theory/shortest-paths.html) · [Trees & Minimum Spanning Trees](topics/algorithms-theory/minimum-spanning-trees.html) · [Rooted Trees, BSTs & Traversals](topics/algorithms-theory/binary-trees.html) |
| 🦾 Artificial Intelligence | [Search Algorithms (BFS, UCS, A*)](topics/artificial-intelligence/search-algorithms.html) · [Automated Planning (STRIPS & PDDL)](topics/artificial-intelligence/ai-planning.html) · [MDPs & Value Iteration](topics/artificial-intelligence/mdp-value-iteration.html) |
<!-- topics:end -->

## Study by semester

Every module of a computer science & engineering degree, semester by semester — open [the Semesters page](https://thevindufernando2003.github.io/visualcs/semesters.html) to track your progress per module.

<!-- semesters:start -->
| Semester | Module | Topics | Status |
|---|---|---|---|
| 3 | `CS1050` Computer Organization & Digital Design | [Combinational Logic & K-Maps](topics/computer-systems/combinational-logic.html) · [Binary Adders & 2’s Complement](topics/computer-systems/binary-adders.html) · [Latches, Flip-Flops & Counters](topics/computer-systems/sequential-logic.html) · [Build a 4-bit Nanoprocessor](topics/computer-systems/nanoprocessor.html) | ✅ complete |
| 3 | `CS2053` Computer Architecture | [RISC-V Instruction Set & Addressing](topics/computer-systems/risc-v-isa.html) · [Pipelining & Hazards](topics/computer-systems/pipelining.html) · [Branch Prediction (2-bit & gshare)](topics/computer-systems/branch-prediction.html) · [Cache Memory](topics/computer-systems/cache-memory.html) · [CPU Performance & Benchmarking](topics/computer-systems/cpu-performance.html) | ✅ complete |
| 3 | Database Systems | [ER Modelling & Relational Mapping](topics/sql/er-modeling.html) · [Functional Dependencies & Normalisation](topics/sql/normalization.html) · [SQL Joins](topics/sql/sql-joins.html) · [Database Indexing (B+ Trees)](topics/sql/database-indexing.html) · [Transactions, Serializability & 2PL](topics/sql/transactions.html) | ✅ complete |
| 3 | Operating Systems | [CPU Scheduling](topics/computer-systems/cpu-scheduling.html) · [Process Synchronisation & Semaphores](topics/computer-systems/process-synchronization.html) · [Deadlocks & the Banker’s Algorithm](topics/computer-systems/deadlocks.html) · [Virtual Memory & Page Replacement](topics/computer-systems/virtual-memory.html) | ✅ complete |
| 3 | `MA3014` Applied Statistics & Engineering Maths | [Hypothesis Testing (z, t, χ², F)](topics/mathematics/hypothesis-testing.html) · [Laplace Transform & ODEs](topics/mathematics/laplace-transform.html) | ✅ complete |
| 3 | Artificial Intelligence | [Search Algorithms (BFS, UCS, A*)](topics/artificial-intelligence/search-algorithms.html) · [Automated Planning (STRIPS & PDDL)](topics/artificial-intelligence/ai-planning.html) · [MDPs & Value Iteration](topics/artificial-intelligence/mdp-value-iteration.html) | ✅ complete |
| 4 | Data Science | — | 🛠️ in progress |
| 4 | `MA2054` Graph Theory | [Graphs: Matrices, Walks & Isomorphism](topics/algorithms-theory/graph-representations.html) · [Euler Circuits & the Chinese Postman](topics/algorithms-theory/euler-paths.html) · [Hamiltonian Cycles & the Travelling Salesman](topics/algorithms-theory/hamiltonian-tsp.html) · [Graph Colouring & Chromatic Polynomials](topics/algorithms-theory/graph-coloring.html) · [Shortest Paths: Dijkstra & Bellman–Ford](topics/algorithms-theory/shortest-paths.html) · [Trees & Minimum Spanning Trees](topics/algorithms-theory/minimum-spanning-trees.html) · [Rooted Trees, BSTs & Traversals](topics/algorithms-theory/binary-trees.html) | ✅ complete |
| 4 | IoT Devices | — | 🛠️ in progress |
| 4 | Linear Algebra | — | 🛠️ in progress |
| 4 | Machine Learning | [Linear & Polynomial Regression](topics/machine-learning/regression.html) · [Logistic Regression](topics/machine-learning/logistic-regression.html) · [Classification & Evaluation](topics/machine-learning/classification.html) · [Decision Trees](topics/machine-learning/decision-trees.html) · [Random Forest](topics/machine-learning/random-forest.html) · [K-Nearest Neighbours](topics/machine-learning/knn.html) · [Support Vector Machines](topics/machine-learning/svm.html) · [Naive Bayes](topics/machine-learning/naive-bayes.html) | 🛠️ in progress |
| 4 | Programming Languages | [Python Names, Objects & Memory](topics/python/python-memory.html) · [Python Iterators & Generators](topics/python/python-generators.html) | 🛠️ in progress |
| 4 | Software Engineering | [Git Internals & Branching](topics/software-engineering/git.html) · [SDLC: Waterfall vs Agile/Scrum](topics/software-engineering/sdlc.html) | 🛠️ in progress |
| 4 | Statistics | — | 🛠️ in progress |
| 4 | Theory of Computing | — | 🛠️ in progress |
| 4 | Sport & Sustainability (HM) | — | 🛠️ in progress |
| 5 | Business Economics | — | 🛠️ in progress |
| 5 | Calculus | — | 🛠️ in progress |
| 5 | Data Science & Engineering Project | [How a Web Request Works](topics/web-tech-stack/http-lifecycle.html) · [Containers & Docker](topics/web-tech-stack/docker.html) · [React Rendering & Reconciliation](topics/react/react-rendering.html) · [React State & Hooks](topics/react/react-hooks.html) | 🛠️ in progress |
| 5 | Data Mining | [Data Mining & KDD](topics/data-mining/data-mining.html) · [Clustering Overview](topics/data-mining/clustering.html) · [K-Means Clustering](topics/data-mining/kmeans.html) · [DBSCAN](topics/data-mining/dbscan.html) · [Hierarchical Clustering](topics/data-mining/hierarchical-clustering.html) · [Apriori Algorithm](topics/data-mining/apriori.html) · [Association Rules](topics/data-mining/association-rules.html) · [Time Series Analysis](topics/data-mining/time-series.html) | 🛠️ in progress |
| 5 | `CS3630` Deep Neural Networks | [Neural Networks](topics/deep-learning/neural-networks.html) · [Convolutional Neural Networks](topics/deep-learning/cnn.html) · [Transformers & Self-Attention](topics/deep-learning/transformers.html) | 🛠️ in progress |
| 5 | Numerical Methods | — | 🛠️ in progress |
| 5 | Operations Research | — | 🛠️ in progress |
| 5 | Professional English | — | 🛠️ in progress |
| 6 | Data Visualization | — | 🛠️ in progress |
| 6 | Engineer & Society | — | 🛠️ in progress |
| 6 | Human–Computer Interaction | — | 🛠️ in progress |
| 6 | Humanities Electives | — | 🛠️ in progress |
| 7 | `CS4523` Advanced Algorithms | — | 🛠️ in progress |
| 7 | `CS4533` Parallel & Concurrent Programming | — | 🛠️ in progress |
| 7 | `CS4661` Natural Language Processing | [Embeddings & Vector Search](topics/ai-engineering/embeddings.html) · [Transformers & Self-Attention](topics/deep-learning/transformers.html) · [Retrieval-Augmented Generation](topics/ai-engineering/rag.html) | 🛠️ in progress |
| 7 | `CS4681` Advanced Machine Learning | — | 🛠️ in progress |
| 7 | `MA4160` Advanced Operational Research | — | 🛠️ in progress |
| 7 | `MN4063` Organizational Behaviour & Management | — | 🛠️ in progress |
| 8 | Big Data Analytics | [Hadoop Ecosystem](topics/data-engineering/hadoop.html) · [HDFS](topics/data-engineering/hdfs.html) · [MapReduce](topics/data-engineering/mapreduce.html) · [Apache Spark](topics/data-engineering/spark.html) · [Apache Kafka](topics/data-engineering/kafka.html) · [Data Warehousing](topics/data-engineering/data-warehousing.html) | 🛠️ in progress |
| 8 | Compiler Design | — | 🛠️ in progress |
| 8 | Distributed Systems | — | 🛠️ in progress |
| 8 | Human Resource Management | — | 🛠️ in progress |
| 8 | Quality Engineering | — | 🛠️ in progress |
<!-- semesters:end -->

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

## How it’s built

```
index.html, dashboard.html, concept-map.html, glossary.html, mock-exam.html, cheatsheets.html, about.html, 404.html
css/   style.css · components.css · animations.css · print.css
js/    registry.js (single source of truth) · core.js · navigation.js · search.js · i18n.js
       stepper.js (timeline + SVG flow engine) · plot.js (canvas kit) · algos.js · quiz.js · topic.js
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

Students, teaching assistants and lecturers are all welcome. Good first contributions:

- 🐞 **Report a content error.** Name the topic and section letter.
- 🌏 **Improve Sinhala/Tamil translations** in `js/i18n.js`.
- ❓ **Add quiz questions or exam answers.** They’re plain data in `js/content/<topic>.js`.
- 🧩 **Add a new topic** in 5 steps; see [CONTRIBUTING.md](CONTRIBUTING.md) and [`topics/_TEMPLATE.html`](topics/_TEMPLATE.html).

See the [ROADMAP](ROADMAP.md) for planned topics (PCA, gradient boosting, Kafka Streams/Flink, OS scheduling, TCP/IP, data structures…).

## Star history

If VisualCS helped you understand something or pass an exam, a ⭐ helps other students find it.

[![Star History Chart](https://api.star-history.com/svg?repos=ThevinduFernando2003/visualcs&type=Date)](https://star-history.com/#ThevinduFernando2003/visualcs&Date)

## Author

Created by **Thevindu Fernando** ([@ThevinduFernando2003](https://github.com/ThevinduFernando2003)), with contributions from the community.

## License & citation

- Code is licensed under the **MIT License** ([LICENSE](LICENSE)).
- Educational text, diagrams and quizzes are licensed under **CC BY-SA 4.0** ([LICENSE-CONTENT](LICENSE-CONTENT)).
- To cite VisualCS in coursework or teaching material, see [CITATION.cff](CITATION.cff).
